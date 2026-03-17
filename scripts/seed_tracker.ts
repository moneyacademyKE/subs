
import { s3 } from '../src/lib/s3';
import { Idea } from '../src/types';
import { markPostSeen } from '../src/lib/tracker';

async function seed() {
  console.log("🌱 Seeding tracker with existing data...");
  const indexFile = s3.file("index.json");
  if (!(await indexFile.exists())) {
    console.log("No index.json found, skipping seed.");
    return;
  }

  const index = await indexFile.json() as Idea[];
  let count = 0;
  for (const idea of index) {
     if (idea.originalLink) {
        await markPostSeen(idea.originalLink);
        count++;
     }
  }
  console.log(`✅ Seeded ${count} unique URLs into tracker.`);
}

seed();
