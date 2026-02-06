import { INVESTMENT_SUBSTACK_SEEDS } from './seeds';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY required");
  process.exit(1);
}

interface InvestmentIdea {
  id: string;
  ticker: string;
  companyName: string;
  thesisContent: string;
  originalLink: string;
  publishedDate: string;
  author: string;
  confidenceScore: number;
}

const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

const IDEAS_DIR = path.join(DATA_DIR, 'ideas');
if (!fs.existsSync(IDEAS_DIR)) fs.mkdirSync(IDEAS_DIR);

async function uploadToR2(filename: string, localPath: string) {
  try {
    // Only upload if file exists
    if (!fs.existsSync(localPath)) return;
    
    // Use --remote to ensure it goes to prod bucket
    const cmd = `npx wrangler r2 object put bouncer-store/${filename} --file=${localPath} --remote`;
    // console.log(`    Syncing: ${filename}`);
    await execAsync(cmd);
  } catch (e) {
    console.error(`    ❌ Failed to upload ${filename}`, e);
  }
}

async function updateIndex(newIdea: InvestmentIdea) {
  const indexPath = path.join(DATA_DIR, 'index.json');
  let index: InvestmentIdea[] = [];
  try {
    if (fs.existsSync(indexPath)) {
      index = JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
    }
    // Add new idea
    index.push(newIdea);
    // Dedup by ID if needed, but ID is random. Dedup by ticker+date?
    // Sort
    index.sort((a,b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime());
    
    fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));
    await uploadToR2('index.json', indexPath);
  } catch (e) {
    console.error("Index update failed", e);
  }
}

async function geminiAnalyze(content: string, url: string, title: string): Promise<InvestmentIdea[]> {
  // Simple check to avoid burning tokens on empty content
  if (content.length < 500) return [];

  const prompt = `
    You are a Senior Investment Analyst (Charlie Munger style).
    Analyze the following Substack post.
    Identify if it contains a SPECIFIC investment idea / stock pitch.
    
    If found, return a JSON array of objects with these fields:
    - ticker: string
    - companyName: string
    - thesisContent: string (The FULL text section discussing this specific idea. Do NOT summarize. Copy relevant paragraphs verbatim. Markdown supported.)
    - confidenceScore: number (1-10)

    CONTENT START:
    Title: ${title}
    URL: ${url}
    ${content.substring(0, 25000)}
    CONTENT END
    
    Return ONLY raw JSON.
  `;

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`;
  
  try {
    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    const data = await response.json() as any;
    let resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const partialIdeas = JSON.parse(resultText);
    if (!Array.isArray(partialIdeas)) return [];

    return partialIdeas
      .filter((idea: any) => idea.confidenceScore >= 7)
      .map((idea: any) => ({
        ...idea,
        id: randomUUID(),
        originalLink: url,
        publishedDate: new Date().toISOString().split('T')[0],
        author: new URL(url).hostname.split('.')[0]
      }));

  } catch (e) {
    // console.error(`Error analyzing ${url}:`, e);
    return [];
  }
}

async function processSeed(seedUrl: string) {
  const hostname = new URL(seedUrl).hostname;
  console.log(`Aggregating: ${hostname}`);
  
  try {
    const postsResponse = await fetch(`https://${hostname}/api/v1/posts?limit=3&sort=new`);
    if (!postsResponse.ok) {
       console.log(`  Skipping ${hostname} (status ${postsResponse.status})`);
       return;
    }
    const posts = await postsResponse.json() as any[];
    if (!Array.isArray(posts)) return;

    for (const post of posts) {
      if (post.is_guest) continue; 
      
      const postUrl = `https://${hostname}/p/${post.slug}`;
      const readerUrl = `https://r.jina.ai/${postUrl}`;
      
      try {
        const contentFn = await fetch(readerUrl);
        const content = await contentFn.text();
        const ideas = await geminiAnalyze(content, postUrl, post.title);
        
        if (ideas.length > 0) {
          console.log(`    !!! Found ${ideas.length} ideas in "${post.title}"`);
          for (const idea of ideas) {
            const filename = `${idea.ticker}_${idea.id}.json`.replace(/[^a-z0-9_\-.]/gi, '_');
            const filePath = path.join(IDEAS_DIR, filename);
            
            // Check if exists
            if (!fs.existsSync(filePath)) {
                fs.writeFileSync(filePath, JSON.stringify(idea, null, 2));
                console.log(`    Saved: ${filename}`);
                await uploadToR2(`ideas/${filename}`, filePath);
                await updateIndex(idea);
            }
          }
        }
      } catch (err) {
        // console.error(`    Failed post ${post.slug}`, err);
      }
    }
  } catch (e) {
    // console.error(`  Failed seed ${hostname}`, e);
  }
}

async function main() {
  console.log("Starting AI Investment Aggregator...");
  // console.log(`Output Dir: ${IDEAS_DIR}`);

  for (const seed of INVESTMENT_SUBSTACK_SEEDS) {
    await processSeed(seed);
    await new Promise(r => setTimeout(r, 1000));
  }
}

main().catch(console.error);
