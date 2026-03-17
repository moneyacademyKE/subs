
import { readdirSync, readFileSync, unlinkSync } from 'fs';
import { join } from 'path';
import { s3 } from '../src/lib/s3';
import { Idea } from '../src/types';

const GEMINI_API_KEY = Bun.env.GEMINI_API_KEY;
const ideasDir = './data/ideas';
const indexFile = './data/index.json';

if (!GEMINI_API_KEY) {
  console.error("❌ GEMINI_API_KEY required");
  process.exit(1);
}

async function geminiRefine(idea: Partial<Idea>): Promise<Partial<Idea>> {
    const prompt = `
        You are a Financial Analyst. 
        I have a partial stock pitch for ${idea.ticker}.
        
        PITCH CONTENT:
        ${idea.thesisContent}
        
        Identify the missing details:
        - companyName: string
        - industry: string (The specific sector)
        - tags: string[] (Short keywords)
        - thesisSummary: string (MAX 240 chars)
        
        Return ONLY raw JSON.
    `;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${GEMINI_API_KEY}`;
    
    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    if (!response.ok) throw new Error(`Gemini Error: ${response.status}`);
    const data = await response.json() as any;
    let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const refined = JSON.parse(text);
    
    return { ...idea, ...refined };
}

async function repair() {
  console.log("🛠️ Starting Data Repair...");

  const files = readdirSync(ideasDir);
  let repairedCount = 0;

  // 1. Cleanup Temp Files
  for (const file of files) {
    if (file.startsWith('_')) {
      console.log(`  - Removing temp file: ${file}`);
      unlinkSync(join(ideasDir, file));
    }
  }

  // 2. Repair Broken Ideas
  const ideaFiles = readdirSync(ideasDir).filter(f => f.endsWith('.json'));
  const index = await s3.file("index.json").json() as Idea[];
  let updatedIndex = [...index];

  for (const file of ideaFiles) {
    const path = join(ideasDir, file);
    const content = JSON.parse(readFileSync(path, 'utf8')) as Idea;

    if (!content.industry || !content.tags || !content.thesisSummary) {
      console.log(`  - Refining ${content.ticker} (${file})...`);
      try {
        const refined = await geminiRefine(content);
        const savedIdea = { ...content, ...refined };
        
        // Write back to individual file
        await Bun.write(path, JSON.stringify(savedIdea));

        // Update in index
        const idx = updatedIndex.findIndex(i => i.id === content.id);
        if (idx !== -1) {
            updatedIndex[idx] = savedIdea as Idea;
        }

        repairedCount++;
        // Small delay for rate limits
        await new Promise(r => setTimeout(r, 1000));
      } catch (e) {
        console.error(`  - Failed to repair ${content.ticker}:`, e);
      }
    }
  }

  // 3. Save Index
  if (repairedCount > 0) {
    console.log(`\n✅ Repaired ${repairedCount} ideas. Saving index.json...`);
    await s3.write('index.json', JSON.stringify(updatedIndex));
  } else {
    console.log("\n✨ No repairs needed.");
  }
}

repair();
