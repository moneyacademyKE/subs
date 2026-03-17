import { syncBatch } from './lib/aggregator';
import { INVESTMENT_SUBSTACK_SEEDS } from './seeds';

const GEMINI_API_KEY = Bun.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.error("❌ GEMINI_API_KEY required in environment");
  process.exit(1);
}

async function main() {
  console.log("🧙🏾‍♂️ Starting Unified AI Investment Aggregator...");
  
  // If user passes a URL, sync only that, otherwise loop through seeds
  const target = Bun.argv[2];
  if (target) {
    await syncBatch(GEMINI_API_KEY!, target);
  } else {
    for (const seed of INVESTMENT_SUBSTACK_SEEDS) {
      await syncBatch(GEMINI_API_KEY!);
      // Rate limiting
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  
  console.log("✅ Aggregation complete.");
}

main().catch(console.error);
