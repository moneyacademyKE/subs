import { INVESTMENT_SUBSTACK_SEEDS } from './seeds';

export interface Idea {
  id: string;
  ticker: string;
  companyName: string;
  thesisSummary: string;
  thesisContent?: string;
  confidenceScore: number;
  originalLink: string;
  author: string;
  publishedDate: string;
  hash?: string;
}

export async function geminiAnalyze(
  content: string, 
  url: string, 
  title: string, 
  apiKey: string
): Promise<Idea[]> {
  if (content.length < 500) return [];

  const prompt = `
    You are a Senior Investment Analyst (Charlie Munger style).
    Analyze the following Substack post.
    Identify if it contains a SPECIFIC investment idea / stock pitch.
    
    If found, return a JSON array of objects with these fields:
    - ticker: string
    - companyName: string
    - thesisSummary: string (MAX 240 chars, high level summary)
    - thesisContent: string (The FULL text section discussing this specific idea. Do NOT summarize. Copy relevant paragraphs verbatim. Markdown supported, but DO NOT include images.)
    - confidenceScore: number (1-10)

    CONTENT START:
    Title: ${title}
    URL: ${url}
    ${content.substring(0, 25000)}
    CONTENT END
    
    Return ONLY raw JSON.
  `;

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
  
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
        // Strip linked images ([![alt](src)](link)) then standard images (![alt](src))
        thesisContent: idea.thesisContent
          ?.replace(/\[\s*!\[.*?\]\(.*?\)\s*\]\(.*?\)/g, '')
          .replace(/!\[.*?\]\(.*?\)/g, '') || '',
        id: crypto.randomUUID(),
        originalLink: url,
        publishedDate: new Date().toISOString().split('T')[0],
        author: new URL(url).hostname.split('.')[0]
      }));
  } catch (e) {
    console.error(`Gemini Error:`, e);
    return [];
  }
}

// Helper: SHA-256 Hash
async function generateHash(text: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Helper: Levenshtein Distance
function levenshteinDistance(a: string, b: string): number {
  const matrix = [];
  for (let i = 0; i <= b.length; i++) { matrix[i] = [i]; }
  for (let j = 0; j <= a.length; j++) { matrix[0][j] = j; }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) == a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1));
      }
    }
  }
  return matrix[b.length][a.length];
}

// Helper: Similarity Check
function isSimilar(a: string, b: string, threshold = 0.3): boolean {
   if (!a || !b) return false;
   if (a === b) return true;
   const dist = levenshteinDistance(a, b);
   const len = Math.max(a.length, b.length);
   return (dist / len) < threshold;
}

export async function syncBatch(env: { BUCKET: R2Bucket; GEMINI_API_KEY: string }) {
  // 1. Pick a random seed to refresh (to spread load)
  const seedUrl = INVESTMENT_SUBSTACK_SEEDS[Math.floor(Math.random() * INVESTMENT_SUBSTACK_SEEDS.length)];
  const hostname = new URL(seedUrl).hostname;
  
  console.log(`[Autonomous Sync] Checking ${hostname}`);

  try {
    // 2. Fetch latest posts
    const postsRes = await fetch(`https://${hostname}/api/v1/posts?limit=1&sort=new`);
    if (!postsRes.ok) return;
    const posts = await postsRes.json() as any[];
    if (!posts || posts.length === 0) return;

    const post = posts[0];
    if (post.is_guest) return;

    const postUrl = `https://${hostname}/p/${post.slug}`;
    const readerUrl = `https://r.jina.ai/${postUrl}`;

    // 3. Analyze content
    const contentRes = await fetch(readerUrl);
    const content = await contentRes.text();
    const ideas = await geminiAnalyze(content, postUrl, post.title, env.GEMINI_API_KEY);

    if (ideas.length > 0) {
      console.log(`[Autonomous Sync] Found ${ideas.length} ideas in ${post.title}`);
      
      // 4. Fetch current index
      const indexObj = await env.BUCKET.get('index.json');
      let index: Idea[] = indexObj ? await indexObj.json() : [];

      for (const idea of ideas) {
        // Generate Content Hash
        const contentFingerprint = `${idea.ticker}-${idea.thesisSummary || ''}`.toLowerCase();
        idea.hash = await generateHash(contentFingerprint);

        // Dedup by hash OR fuzzy match
        const existingIdx = index.findIndex(i => 
             i.hash === idea.hash || 
             (i.ticker === idea.ticker && isSimilar(i.thesisSummary, idea.thesisSummary))
        );

        if (existingIdx !== -1) {
           console.log(`[Dedupe] Collision: ${idea.ticker}. New(${idea.confidenceScore}) vs Old(${index[existingIdx].confidenceScore})`);
           // Merge: Keep higher confidence, or if equal, keep newer
           if (idea.confidenceScore > index[existingIdx].confidenceScore) {
               console.log(`[Dedupe] Upgrading ${idea.ticker} to better version.`);
               index[existingIdx] = idea;
               // Also save individual file for the new version
               const filename = `ideas/${idea.ticker}_${idea.id}.json`.replace(/[^a-z0-9_\-./]/gi, '_');
               await env.BUCKET.put(filename, JSON.stringify(idea));
           }
        } else {
             index.push(idea);
             // Save individual idea for archival
             const filename = `ideas/${idea.ticker}_${idea.id}.json`.replace(/[^a-z0-9_\-./]/gi, '_');
             await env.BUCKET.put(filename, JSON.stringify(idea));
        }
      }

      // 5. Sort & Save Index
      index.sort((a, b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime());
      await env.BUCKET.put('index.json', JSON.stringify(index.slice(0, 500))); // Keep latest 500
    }
  } catch (e) {
    console.error(`[Autonomous Sync] Failed ${hostname}:`, e);
  }
}
