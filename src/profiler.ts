import { INVESTMENT_SUBSTACK_SEEDS as SUBSTACK_SEEDS } from './seeds';
const GEMINI_API_KEY = "AIzaSyCLPbiszoHTVek7jJ-RHkCSVqCQ83_Bkd8";

async function getStockIdeaCount(content: string): Promise<number> {
  const prompt = `
    Analyze the following Substack post content. 
    Count the number of distinct stock ideas (tickers / company pitches) mentioned.
    A stock idea should be a specific company that the author is discussing as an investment opportunity or specific analysis.
    Return ONLY the integer count.

    CONTENT:
    ${content.substring(0, 10000)}
  `;

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`;
  
  try {
    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json() as any;
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const count = parseInt(resultText?.trim() || "0");
    return isNaN(count) ? 0 : count;
  } catch {
    return 0;
  }
}

async function profileSubstack(url: string) {
  const hostname = new URL(url).hostname;
  console.log(`\nProfiling: ${hostname}`);
  
  try {
    const postsResponse = await fetch(`https://${hostname}/api/v1/posts?limit=3&sort=new`);
    const posts = await postsResponse.json() as any[];
    
    let totalIdeas = 0;
    if (Array.isArray(posts)) {
      for (const post of posts) {
        console.log(`  Deep analyzing: ${post.title}`);
        const postUrl = `https://${hostname}/p/${post.slug}`;
        const readerUrl = `https://r.jina.ai/${postUrl}`;
        
        try {
          const contentResp = await fetch(readerUrl);
          const content = await contentResp.text();
          const ideaCount = await getStockIdeaCount(content);
          console.log(`    Ideas found: ${ideaCount}`);
          totalIdeas += ideaCount;
        } catch (err) {
          console.error(`    Failed to fetch content for ${post.slug}`);
        }
      }
    }
    
    console.log(`  Total Stock Ideas in last 3 posts: ${totalIdeas}`);
    return { hostname, score: totalIdeas };
  } catch (e: any) {
    console.error(`  Error profiling ${hostname}: ${e.message}`);
    return { hostname, score: 0 };
  }
}

async function main() {
  if (!GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY environment variable is required");
    process.exit(1);
  }

  const results = [];
  // Process in batches of 10 (Balanced Speed/Stability)
  const BATCH_SIZE = 10;
  for (let i = 0; i < SUBSTACK_SEEDS.length; i += BATCH_SIZE) {
    const batch = SUBSTACK_SEEDS.slice(i, i + BATCH_SIZE);
    console.log(`\n--- Batch ${Math.floor(i/BATCH_SIZE)+1}/${Math.ceil(SUBSTACK_SEEDS.length/BATCH_SIZE)} ---`);
    const batchResults = await Promise.all(batch.map(url => profileSubstack(url)));
    results.push(...batchResults);
  }

  results.sort((a, b) => b.score - a.score);
  console.log("\n--- RANKING ---");
  results.forEach((r, i) => {
    console.log(`${i+1}. ${r.hostname}: ${r.score} ideas`);
  });
}

main();
