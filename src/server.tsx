import { Hono } from 'hono';
import { Idea } from './types';
import { s3 } from './lib/s3';
import { HomePage, IdeaDetailPage, AdminPage } from './templates';
import { generateMoeReport, syncBatch, startScraperLoop, getScraperStatus } from './lib/aggregator';

// ============================================================================
// 1. DATA (The "Value") - Pure Retrieval
// ============================================================================
const GEMINI_API_KEY = (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : null) || '';
const ADMIN_TOKEN = "nerd-token-123";

// Initialize Scraper 🤖
if (GEMINI_API_KEY) {
    startScraperLoop(GEMINI_API_KEY).catch(console.error);
}

// ============================================================================
// 3. IO (The "System") - Hono App
// ============================================================================
const app = new Hono();

app.get('/admin', (c) => c.html(<AdminPage />));

app.get('/api/admin/scraper/status', (c) => {
    const token = c.req.query('token');
    if (token !== ADMIN_TOKEN) return c.json({ error: 'Unauthorized' }, 401);
    return c.json(getScraperStatus());
});

app.post('/api/admin/generate', async (c) => {
    const token = c.req.query('token');
    if (token !== ADMIN_TOKEN) return c.json({ error: 'Unauthorized' }, 401);

    const { symbol } = await c.req.json();
    if (!symbol) return c.json({ error: 'Missing symbol' }, 400);

    try {
        const idea = await generateMoeReport(GEMINI_API_KEY, symbol);
        return c.json({ success: true, symbol, id: idea.id });
    } catch (e: any) {
        console.error('Research Error:', e);
        return c.json({ error: e.message }, 500);
    }
});

app.get('/idea/:id', async (c) => {
    const id = c.req.param('id');
    try {
        const indexFile = s3.file('index.json');
        if (await indexFile.exists()) {
            const ideas = await indexFile.json() as Idea[];
            const idea = ideas.find(i => i.id === id);
            if (idea) return c.html(<IdeaDetailPage idea={idea} />);
        }
    } catch (e) {
        console.error('S3 Error fetching idea:', e);
    }

    return c.text('Idea not found or storage error', 404);
});

app.get('/', async (c) => {
  let ideas: Idea[] = [];
  try {
    const indexFile = s3.file('index.json');
    if (await indexFile.exists()) {
      ideas = await indexFile.json();
    }
  } catch (e) {
    console.error('Failed to fetch ideas from S3', e);
  }

  return c.html(<HomePage ideas={ideas} />);
});

export default {
  fetch: app.fetch,
};
