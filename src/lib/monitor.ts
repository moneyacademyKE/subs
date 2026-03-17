import * as fs from 'node:fs';
import { join } from 'node:path';
import { s3 } from './s3';
import { Idea } from '../types';

const ideasDir = './data/ideas';

export interface IntegrityReport {
  totalFiles: number;
  brokenIdeas: Array<{ file: string; ticker: string; missingFields: string[] }>;
  orphanedTempFiles: string[];
}

/**
 * Rich Hickey: "Monitor the state, don't just hope for the best."
 * This utility audits the local filesystem (mocked S3) for data quality issues.
 */
export async function checkIntegrity(): Promise<IntegrityReport> {
  let files = [];
  try {
    files = fs.readdirSync(ideasDir).filter(f => f.endsWith('.json'));
  } catch (e) {
    console.error(`[Monitor] Failed to read ideas directory:`, e);
    return { totalFiles: 0, brokenIdeas: [], orphanedTempFiles: [] };
  }
  let brokenIdeas = [];
  let orphanedTempFiles = [];

  for (const file of files) {
    const path = join(ideasDir, file);
    
    // Cleanup Temp Files (underscore-prefixed)
    if (file.startsWith('_')) {
      orphanedTempFiles.push(path);
      try {
        fs.unlinkSync(path);
      } catch (e) {
        console.error(`[Monitor] Failed to delete temp file ${file}:`, e);
      }
      continue;
    }

    try {
      const content = JSON.parse(fs.readFileSync(path, 'utf8'));
      const missingFields = [];
      if (!content.industry) missingFields.push('industry');
      if (!content.tags) missingFields.push('tags');
      if (!content.thesisSummary) missingFields.push('thesisSummary');
      if (!content.thesisContent) missingFields.push('thesisContent');

      if (missingFields.length > 0) {
        brokenIdeas.push({ file, ticker: content.ticker || 'UNKNOWN', missingFields });
      }
    } catch (e) {
      console.error(`[Monitor] Corrupted JSON in ${file}`);
      brokenIdeas.push({ file, ticker: 'CORRUPTED', missingFields: ['JSON_VALIDITY'] });
    }
  }

  return {
    totalFiles: files.length,
    brokenIdeas,
    orphanedTempFiles
  };
}
