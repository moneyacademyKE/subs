
import { syncBatch } from '../src/lib/aggregator';

const GEMINI_API_KEY = Bun.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
  console.error("❌ GEMINI_API_KEY required");
  process.exit(1);
}

async function testSync() {
  console.log("🧪 Testing Deduplication...");
  // Use a known seed
  await syncBatch(GEMINI_API_KEY, 'https://defiweekly.substack.com');
  console.log("🧪 Test complete. Check logs for 'Skipping seen post'.");
}

testSync();
