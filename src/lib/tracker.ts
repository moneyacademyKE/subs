import { s3 } from './s3';

const TRACKER_FILE = 'seen_posts.json';

/**
 * Rich Hickey: "Standardize the protocol, not the provider."
 * This simple tracker ensures we don't re-process the same URLs.
 * It's persistent across syncs.
 */
export async function getSeenPosts(): Promise<Set<string>> {
  try {
    const file = s3.file(TRACKER_FILE);
    if (await file.exists()) {
      const data = await file.json();
      return new Set(data);
    }
  } catch (e) {
    console.warn('[Tracker] Failed to load seen posts:', e);
  }
  return new Set();
}

export async function markPostSeen(url: string) {
  try {
    const seen = await getSeenPosts();
    if (!seen.has(url)) {
      seen.add(url);
      await s3.write(TRACKER_FILE, JSON.stringify(Array.from(seen)));
      console.log(`[Tracker] Marked seen: ${url}`);
    }
  } catch (e) {
    console.error(`[Tracker] Failed to mark seen ${url}:`, e);
  }
}

export async function isPostSeen(url: string): Promise<boolean> {
  const seen = await getSeenPosts();
  return seen.has(url);
}
