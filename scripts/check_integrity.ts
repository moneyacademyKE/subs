
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const ideasDir = './data/ideas';
const indexFile = './data/index.json';

async function audit() {
  console.log("🕵️ Analyzing data integrity...");

  const files = readdirSync(ideasDir).filter(f => f.endsWith('.json'));
  let brokenIdeas = [];
  let tempFiles = [];

  for (const file of files) {
    const path = join(ideasDir, file);
    if (file.startsWith('_')) {
      tempFiles.push(path);
      continue;
    }

    try {
      const content = JSON.parse(readFileSync(path, 'utf8'));
      const missingFields = [];
      if (!content.industry) missingFields.push('industry');
      if (!content.tags) missingFields.push('tags');
      if (!content.thesisSummary) missingFields.push('thesisSummary');
      if (!content.thesisContent) missingFields.push('thesisContent');

      if (missingFields.length > 0) {
        brokenIdeas.push({ file, ticker: content.ticker, missingFields });
      }
    } catch (e) {
      console.error(`❌ Corrupted file: ${file}`);
    }
  }

  console.log(`\n📊 SUMMARY:`);
  console.log(`- Total Idea Files: ${files.length}`);
  console.log(`- Broken Ideas: ${brokenIdeas.length}`);
  console.log(`- Orphaned Temp Files: ${tempFiles.length}`);

  if (brokenIdeas.length > 0) {
    console.log("\n⚠️ Broken Ideas Detail:");
    brokenIdeas.slice(0, 10).forEach(b => console.log(`  - ${b.ticker} (${b.file}): Missing ${b.missingFields.join(', ')}`));
    if (brokenIdeas.length > 10) console.log(`  ... and ${brokenIdeas.length - 10} more`);
  }

  if (tempFiles.length > 0) {
    console.log("\n🧹 Orphaned Temp Files:");
    tempFiles.forEach(t => console.log(`  - ${t}`));
  }
}

audit();
