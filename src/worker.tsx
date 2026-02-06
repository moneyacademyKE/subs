import { Hono } from 'hono';
import { fc } from 'hono/jsx';
import { ANEMONE_THEME_CSS } from './theme';
import { syncBatch, type Idea } from './aggregator.server';

// ============================================================================
// 1. DATA (The "Value") - Pure Retrieval
// ============================================================================
type Env = {
  BUCKET: R2Bucket;
  GEMINI_API_KEY: string;
};

// ============================================================================
// 2. LOGIC (The "Transformation") - Pure Components (JSX)
// ============================================================================
const Layout = (props: { children: any; title?: string }) => (
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>{props.title || 'subs'}</title>
      <style>{ANEMONE_THEME_CSS}</style>
    </head>
    <body>
      <nav id="nav-bar">
        <a href="/"> /home/ </a>
        <a href="https://subs.moecapital.com" target="_blank"> /live/ </a>
        <div id="theme-toggle" class="theme-toggle" role="button" tabindex={0}>
          <svg class="icon"><use href="#theme-icon"></use></svg>
        </div>
      </nav>
      <main class="container">
        {props.children}
      </main>
      <footer>
        <p>Design inspired by <a href="https://github.com/exo-explore/exo" target="_blank">exo</a> • Powered by Nerd-Minimal</p>
      </footer>
    </body>
  </html>
);

const stripMarkdownImages = (text: string) => {
  if (!text) return '';
  // 1. Remove linked images: [![alt](src)](link)
  // 2. Remove standard images: ![alt](src)
  return text
    .replace(/\[\s*!\[.*?\]\(.*?\)\s*\]\(.*?\)/g, '')
    .replace(/!\[.*?\]\(.*?\)/g, '');
};

const IdeaDetailPage = ({ idea }: { idea: Idea }) => (
  <Layout title={`${idea.ticker} - Subs`}>
    <header style="margin-bottom: 2rem;">
        <a href="/" style="font-size: 0.9rem; color: #666;">← Back to Ideas</a>
        <h1 style="margin-top: 1rem; margin-bottom: 0.5rem;">{idea.ticker} · {idea.companyName}</h1>
        <div class="meta" style="font-size: 1rem;">
            <span class="accent-data">{idea.publishedDate}</span>
            <span>•</span>
            <span>Score: <strong class="accent-data">{idea.confidenceScore}/10</strong></span>
            <span>•</span>
            <span>by @{idea.author}</span>
        </div>
        <p><a href={idea.originalLink} target="_blank" style="font-size: 0.9rem;">Read Original Source ↗</a></p>
    </header>
    
    <article>
        <h3 style="margin-top: 0;">Thesis Summary</h3>
        <blockquote style="margin-bottom: 2rem;">
            {stripMarkdownImages(idea.thesisSummary)}
        </blockquote>

        <h3>Detailed Analysis</h3>
        <div style="line-height: 1.8; color: #333; white-space: pre-wrap;">
            {stripMarkdownImages(idea.thesisContent || 'No deep dive content available.')}
        </div>
    </article>
  </Layout>
);

const IdeaItem = ({ idea }: { idea: Idea }) => (
  <li>
    <a href={`/idea/${idea.id}`} class="idea-title">
      {idea.ticker || '???'} · {idea.companyName || 'Unknown'}
    </a>
    <div class="meta">
      <span class="accent-data">{idea.publishedDate || 'N/A'}</span>
      <span>•</span>
      <span>Score: <strong class="accent-data">{idea.confidenceScore || 0}/10</strong></span>
      <span>•</span>
      <span>by @{idea.author || 'unknown'}</span>
    </div>
    <blockquote class="excerpt">
      {stripMarkdownImages(idea.thesisSummary || idea.thesisContent || 'No summary available.')}
    </blockquote>
  </li>
);

// ============================================================================
// 3. IO (The "System") - Hono App
// ============================================================================
const app = new Hono<{ Bindings: Env }>();

app.get('/idea/:id', async (c) => {
    const id = c.req.param('id');
    let idea: Idea | undefined;

    // MVP: Look up in main index.json for speed
    // (Ideally we fetches ideas/ticker_id.json from R2, but index is hot cached)
    if (c.env.BUCKET) {
        const obj = await c.env.BUCKET.get('index.json');
        if (obj) {
            const ideas = await obj.json() as Idea[];
            idea = ideas.find(i => i.id === id);
        }
    }

    if (!idea) {
        return c.text('Idea not found', 404);
    }

    return c.html(<IdeaDetailPage idea={idea} />);
});

app.get('/', async (c) => {
  // Trigger autonomous sync in background
  c.executionCtx.waitUntil(syncBatch({ BUCKET: c.env.BUCKET, GEMINI_API_KEY: c.env.GEMINI_API_KEY }));

  let ideas: Idea[] = [];
  try {
    if (c.env.BUCKET) {
      const obj = await c.env.BUCKET.get('index.json');
      if (obj) {
        ideas = await obj.json();
      }
    }
  } catch (e) {
    console.error('Failed to fetch ideas', e);
  }

  return c.html(
    <Layout>
      <h2 id="blog-posts">Investment Insights</h2>
      {ideas.length > 0 ? (
        <ul class="title-list">
          {ideas.map((idea) => <IdeaItem idea={idea} />)}
        </ul>
      ) : (
        <p>No insights found. <a href="/scrape" class="accent-data">Connect & Scrape</a></p>
      )}
    </Layout>
  );
});

export default app;
