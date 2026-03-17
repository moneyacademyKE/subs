import { geminiAnalyze, withRetry } from "./lib/aggregator";
import { s3 } from "./lib/s3";
import { Idea } from "./types";

/**
 * Rich Hickey: "Data is more important than the code that processes it."
 * This script repairs historical data to align with Phases 7 & 8.
 */

async function backfill() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is required.");
    process.exit(1);
  }

  console.log("[Backfill] Starting parallel enrichment of historical data...");
  
  const indexFile = s3.file("index.json");
  if (!(await indexFile.exists())) {
    console.error("index.json not found.");
    return;
  }

  const index: Idea[] = await indexFile.json();
  const CONCURRENCY = 5;
  const enrichedIndex: Idea[] = [];

  // Working in batches to balance speed and rate limits
  for (let i = 0; i < index.length; i += CONCURRENCY) {
    const batch = index.slice(i, i + CONCURRENCY);
    console.log(`[Backfill] Processing batch ${Math.floor(i/CONCURRENCY) + 1}/${Math.ceil(index.length/CONCURRENCY)}...`);

    const results = await Promise.all(batch.map(async (idea) => {
      try {
        const url = new URL(idea.originalLink);
        const postSlug = url.pathname.split('/').pop();
        const apiUri = `https://${url.hostname}/api/v1/posts/${postSlug}`;
        
        const postRes = await fetch(apiUri);
        if (!postRes.ok) return idea;
        
        const postData = await postRes.json() as any;
        const sourceDate = postData.post_date;

        const readerUrl = `https://r.jina.ai/${idea.originalLink}`;
        const content = await withRetry(async () => {
             const res = await fetch(readerUrl);
             if (!res.ok) throw new Error(`Jina Error: ${res.status}`);
             return res.text();
        });

        const ideas = await withRetry(() => 
             geminiAnalyze(content, idea.originalLink, idea.companyName, apiKey, sourceDate)
        );
        
        if (ideas.length > 0) {
          const enrichedIdea = ideas.find(i => i.ticker === idea.ticker) || ideas[0];
          enrichedIdea.id = idea.id;
          await s3.write(`ideas/${enrichedIdea.ticker}_${enrichedIdea.id}.json`, JSON.stringify(enrichedIdea));
          console.log(`[Backfill] Enriched ${idea.ticker}: ${enrichedIdea.publishedDate}`);
          return enrichedIdea;
        }
        return idea;
      } catch (e) {
        console.error(`[Backfill] Error processing ${idea.ticker}:`, e);
        return idea;
      }
    }));

    enrichedIndex.push(...results);
    // Minimal breather between batches
    await new Promise(r => setTimeout(r, 1000));
  }

  enrichedIndex.sort((a, b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime());
  await s3.write("index.json", JSON.stringify(enrichedIndex.slice(0, 500)));
  console.log("[Backfill] Completed. index.json updated.");
}

backfill();
