import { INVESTMENT_SUBSTACK_SEEDS } from '../seeds';
import { s3 } from './s3';
import { Idea } from '../types';
import { deepResearch } from './researcher';
import { checkIntegrity, IntegrityReport } from './monitor';
import { isPostSeen, markPostSeen } from './tracker';

/**
 * Layer 1: Static Heuristics (Economos Gating)
 * If no ticker is found in the first 5k chars, skip expensive LLM.
 */
export function likelyContainsTicker(title: string, content: string): boolean {
  const tickerRegex = /(\$[A-Z]{1,5}|[A-Z]{1,5}:[A-Z]{1,5})/g;
  return tickerRegex.test(title) || tickerRegex.test(content.substring(0, 5000));
}

/**
 * Exchange Validation Gate: Prevents false-positive ticker research.
 */
export function isValidTicker(ticker: string): boolean {
  if (!ticker || ticker.length < 2 || ticker.length > 6) return false;
  // Exclude common false positives (abbreviations that look like tickers)
  const falsePositives = ["AND", "FOR", "THE", "USA", "SEC", "CEO", "CFO", "IPO", "ETF", "SPY"];
  if (falsePositives.includes(ticker.toUpperCase())) return false;
  return /^[A-Z]{2,6}$/.test(ticker.toUpperCase()) || ticker.includes(':');
}

export async function geminiAnalyze(
  content: string,
  url: string,
  title: string,
  apiKey: string,
  sourceDate?: string
): Promise<Idea[]> {
  // Layer 1 Gate
  if (!likelyContainsTicker(title, content)) {
    console.log(`[Economos] Gating "${title}": No ticker patterns found. Skipping LLM.`);
    return [];
  }

  if (content.length < 500) {
    console.log(`[Scraper] Skipping ${title}: Content too short (${content.length} chars)`);
    return [];
  }

  console.log(`[Scraper] Analyzing "${title}" (${content.length} chars)...`);

  const prompt = `
    You are a Senior Investment Analyst (Charlie Munger style).
    Analyze the following Substack post.
    Identify if it contains a SPECIFIC investment idea / stock pitch.
    
    If found, return a JSON array of objects with these fields:
    - ticker: string
    - companyName: string
    - industry: string (The specific sector or industry, e.g. "Cloud Infrastructure", "Fintech", "Semiconductors")
    - tags: string[] (Short keywords, e.g. ["AI", "SaaS", "Growth", "Deep Value"])
    - thesisSummary: string (MAX 240 chars, high level summary)
    - thesisContent: string (The FULL text section discussing this specific idea. Do NOT summarize. Copy relevant paragraphs verbatim. Markdown supported, but DO NOT include images.)

    CONTENT START:
    Title: ${title}
    URL: ${url}
    ${content.substring(0, 25000)}
    CONTENT END
    
    Return ONLY raw JSON.
  `;

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${apiKey}`;

  try {
    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    if (!response.ok) {
      console.error(`[Scraper] Gemini API Error: ${response.status} ${await response.text()}`);
      return [];
    }

    const data = await response.json() as any;
    const candidates = data?.candidates || [];
    const firstCandidate = candidates[0];
    const parts = firstCandidate?.content?.parts || [];
    let resultText = parts[0]?.text || "[]";

    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();

    const partialIdeas = JSON.parse(resultText);
    if (!Array.isArray(partialIdeas)) {
      console.log(`[Scraper] No ideas extracted from "${title}"`);
      return [];
    }

    const ideas = partialIdeas;


    return ideas.map((idea: any) => {
      // Ensure we use the source date if provided, otherwise fallback to now
      const dateStr = sourceDate || new Date().toISOString();
      const isoDate = new Date(dateStr).toISOString().split('T')[0];

      return {
        ...idea,
        thesisContent: idea.thesisContent
          ?.replace(/\[\s*!\[.*?\]\(.*?\)\s*\]\(.*?\)/g, '')
          .replace(/!\[.*?\]\(.*?\)/g, '') || '',
        id: crypto.randomUUID(),
        originalLink: url,
        publishedDate: isoDate,
        author: new URL(url).hostname.split('.')[0]
      };
    });
  } catch (e) {
    console.error(`[Scraper] Analysis Error:`, e);
    return [];
  }
}

export async function generateHash(text: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function levenshteinDistance(a: string, b: string): number {
  const matrix = Array.from({ length: b.length + 1 }, (_, i) => [i]);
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

export function isSimilar(a: string, b: string, threshold = 0.3): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const dist = levenshteinDistance(a, b);
  const len = Math.max(a.length, b.length);
  return (dist / len) < threshold;
}

export async function generateMoeReport(apiKey: string, symbol: string): Promise<Idea> {
  const prompt = `Analyze ONLY the company: ${symbol}. 
- Be concise, analytical, and concrete, with no filler or marketing language.
- Response must be a raw JSON object with these fields:
  ticker: string
  companyName: string
  industry: string
  tags: string[]
  thesisSummary: string (MAX 240 chars)
  thesisContent: string (The FULL deep dive analysis. Markdown supported.)

Tone: Analytical, neutral, precise (style of Morgan Housel).`;

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${apiKey}`;

  const response = await fetch(geminiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      system_instruction: { parts: [{ text: "You are Moe, a world-class financial analyst. Output ONLY raw JSON." }] }
    })
  });

  if (!response.ok) throw new Error(`Gemini Error: ${await response.text()}`);

  const data = await response.json() as any;
  let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  text = text.replace(/```json/g, '').replace(/```/g, '').trim();

  const idea = JSON.parse(text);
  const fullIdea: Idea = {
    ...idea,
    id: crypto.randomUUID(),
    originalLink: `https://finance.yahoo.com/quote/${symbol}`,
    publishedDate: new Date().toISOString().split('T')[0],
    author: 'Moe'
  };

  // Write to S3
  const indexFile = s3.file("index.json");
  let index: Idea[] = await indexFile.exists() ? await indexFile.json() : [];
  index.unshift(fullIdea);
  await s3.write(`ideas/${fullIdea.ticker}_${fullIdea.id}.json`, JSON.stringify(fullIdea));
  await s3.write('index.json', JSON.stringify(index.slice(0, 500)));

  return fullIdea;
}

let scraperRunning = false;
let lastSyncTime: string | null = null;
let syncStats = {
  totalIdeasFound: 0,
  seedsChecked: 0,
  healthReport: null as IntegrityReport | null
};

export const getScraperStatus = () => ({
  isRunning: scraperRunning,
  lastSync: lastSyncTime,
  stats: syncStats
});

export async function startScraperLoop(apiKey: string) {
  if (scraperRunning) return;
  scraperRunning = true;
  console.log('[Scraper] Background engine activated.');

  // Run immediately on start, then interval
  runSync(apiKey);
  setInterval(() => runSync(apiKey), 5 * 60 * 1000); // Every 5 mins
}

export async function runSync(apiKey: string) {
  console.log('[Scraper] Heartbeat - starting batch sync...');
  try {
    await syncBatch(apiKey);

    // Integrity Monitoring after sync
    console.log('[Scraper] Running integrity audit...');
    syncStats.healthReport = await checkIntegrity();
    if (syncStats.healthReport.brokenIdeas.length > 0) {
      console.warn(`[Monitor] Found ${syncStats.healthReport.brokenIdeas.length} broken ideas!`);
    }

    lastSyncTime = new Date().toISOString();
    syncStats.seedsChecked += 1;
  } catch (e) {
    console.error('[Scraper] Loop Error:', e);
  }
}

export async function withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 3000): Promise<T> {
  try {
    const result = await fn();
    // Content-integrity check: If it's a string and too short, it might be a rate-limit page
    if (typeof result === 'string' && result.trim().length < 500) {
      throw new Error("Content suspiciously short (potentially rate-limited)");
    }
    return result;
  } catch (e) {
    if (retries <= 0) throw e;
    const actualDelay = delay + Math.random() * 3000; // More jitter
    console.warn(`[Autoheal] Retrying due to: ${e instanceof Error ? e.message : 'Unknown'}... (${retries} left)`);
    await new Promise(r => setTimeout(r, actualDelay));
    return withRetry(fn, retries - 1, delay * 2);
  }
}

export async function syncBatch(apiKey: string, forceSeed?: string) {
  const seedUrl = forceSeed || INVESTMENT_SUBSTACK_SEEDS[Math.floor(Math.random() * INVESTMENT_SUBSTACK_SEEDS.length)];
  const hostname = new URL(seedUrl).hostname;

  console.log(`[Sync] Checking ${hostname}`);

  try {
    const postsRes = await fetch(`https://${hostname}/api/v1/posts?limit=5&sort=new`);
    if (!postsRes.ok) return;
    const posts = await (postsRes.json() as Promise<any[]>);
    if (!posts || posts.length === 0) return;

    // Concurrency control for index.json to avoid race conditions
    const indexLock = new Map<string, boolean>();

    // Sequential processing within the batch for stability, or could use p-limit
    for (const post of posts) {
      if (post.is_guest) continue;

      const postUrl = `https://${hostname}/p/${post.slug}`;

      // Deduplication: Skip if already processed
      if (await isPostSeen(postUrl)) {
        console.log(`[Sync] Skipping seen post: ${postUrl}`);
        continue;
      }

      const readerUrl = `https://r.jina.ai/${postUrl}`;

      try {
        const content = await withRetry(async () => {
          const res = await fetch(readerUrl);
          if (!res.ok) throw new Error(`Jina Error: ${res.status}`);
          return res.text();
        });

        const ideas = await withRetry(() =>
          geminiAnalyze(content, postUrl, post.title, apiKey, post.post_date)
        );

        if (ideas.length > 0) {
          console.log(`[Sync] Found ${ideas.length} ideas in ${post.title}`);
          syncStats.totalIdeasFound += ideas.length;

          for (const idea of ideas) {
            // Re-read index inside the loop to ensure we have the latest state
            const indexFile = s3.file("index.json");
            let index: Idea[] = await indexFile.exists() ? await indexFile.json() : [];

            const existingIdx = index.findIndex(i =>
              (i.ticker === idea.ticker && isSimilar(i.thesisSummary, idea.thesisSummary))
            );

            if (existingIdx === -1) {
              // 1. Initial write
              await s3.write(`ideas/${idea.ticker}_${idea.id}.json`, JSON.stringify(idea));

              // 2. Perform Deep Research BEFORE adding to index to ensure data completeness
              // Exchange Validation Gate (Economos Phase 2)
              if (!isValidTicker(idea.ticker)) {
                console.log(`[Economos] Skipping research for invalid ticker: ${idea.ticker}`);
              } else {
                try {
                  const report = await deepResearch(idea.ticker, idea.thesisSummary, apiKey);
                  idea.research = report;
                  // Re-write idea file with research
                  await s3.write(`ideas/${idea.ticker}_${idea.id}.json`, JSON.stringify(idea));
                  console.log(`[AutoResearch] Completed deep validation for ${idea.ticker}`);
                } catch (resErr) {
                  console.warn(`[AutoResearch] Failed for ${idea.ticker}, continuing...`);
                }
              }

              // 3. Update index
              index.push(idea);
              index.sort((a, b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime());
              await s3.write('index.json', JSON.stringify(index.slice(0, 500)));
            }
          }
        }

        // Mark as seen regardless of whether ideas were found (to avoid re-scanning empty posts)
        await markPostSeen(postUrl);

      } catch (err) {
        console.error(`[Autoheal] Failed to process ${post.title}:`, err);
      }
    }
  } catch (e) {
    console.error(`[Sync] Failed ${hostname}:`, e);
  }
}
