import { FC } from 'hono/jsx';
import { anemoneTheme } from './theme';
import { Idea } from './types';

// ============================================================================
// 1. HELPERS
1. // ============================================================================
const stripMarkdownImages = (text: string) => {
  if (!text) return '';
  return text
    .replace(/\[\s*!\[.*?\]\(.*?\)\s*\]\(.*?\)/g, '')
    .replace(/!\[.*?\]\(.*?\)/g, '');
};

const markdownToHtml = (md: string): string => {
  if (!md) return '';
  return md
    .replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>')
    .replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^- (.*)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hula])(.+)$/gm, '<p>$1</p>')
    .replace(/<p><\/p>/g, '');
};

// ============================================================================
// 2. COMPONENTS
// ============================================================================

export const Layout: FC<{ children: any; title?: string }> = (props) => (
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>{props.title || 'CRITICAL INSIGHT'}</title>
      <style>{anemoneTheme}</style>
    </head>
    <body data-theme="dark">
      <header>
        <nav>
          <ul>
            <li><a href="/">/home/</a></li>
            <li><a href="/admin">/admin/</a></li>
            <li><a href="https://criticalinsight.moecapital.com" target="_blank">/live/</a></li>
          </ul>
        </nav>
      </header>
      <main>
        {props.children}
      </main>
      <footer>
        <p>
          Made using <a href="https://github.com/Speyll/anemone">anemone</a> Zola theme • 
          Managed by <a href="https://google.com">Software Factory</a>
        </p>
      </footer>
    </body>
  </html>
);

export const IdeaItem: FC<{ idea: Idea }> = ({ idea }) => (
  <li>
    <span style="color: var(--text-light); font-size: 0.8rem; margin-right: 0.5rem;">{idea.publishedDate}</span>
    <a href={`/idea/${idea.id}`}>
      <strong>[{idea.ticker || '???'}]</strong> {idea.companyName || 'Unknown Idea'}
      <span style="color: var(--text-light); opacity: 0.7;"> @ {idea.author}</span>
    </a>
  </li>
);

export const HomePage: FC<{ ideas: Idea[] }> = (props) => (
  <Layout>
    <h1>Investment Insights</h1>
    <p>Minimalist research logs for high-conviction ideas. Focus on the core thesis, ignore the noise.</p>
    
    <h2>Recent Analysis</h2>
    {props.ideas.length > 0 ? (
      <ul>
        {props.ideas.map((idea) => <IdeaItem idea={idea} />)}
      </ul>
    ) : (
      <p><i>No insights found yet. Checking seeds...</i></p>
    )}
  </Layout>
);

export const IdeaDetailPage: FC<{ idea: Idea }> = ({ idea }) => (
  <Layout title={`${idea.ticker} - Analysis | CRITICAL INSIGHT`}>
    <header>
        <h1 style="margin-bottom: 0;">{idea.companyName} ({idea.ticker})</h1>
        <p style="color: var(--text-light); margin-top: 0.5rem; font-size: 0.9rem;">
          Published {idea.publishedDate} • by {idea.author}
        </p>
        
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 1rem;">
          {idea.industry && <span class="tag" style="background: var(--bg-alt); color: var(--accent); padding: 0.2rem 0.6rem; border: 1px solid var(--accent); font-size: 0.8rem;">{idea.industry}</span>}
          {idea.tags?.map(tag => (
            <span class="tag" style="background: var(--bg-alt); padding: 0.2rem 0.6rem; border: 1px solid var(--border); font-size: 0.8rem; color: var(--text-light);">{tag}</span>
          ))}
        </div>

        <div style="display: flex; gap: 1rem; margin-top: 1rem; font-size: 0.85rem;">
          <a href={idea.originalLink} target="_blank" style="color: var(--accent);">Original Post ↗</a>
          {idea.ticker && (
            <>
              <a href={`https://www.sec.gov/cgi-bin/browse-edgar?CIK=${idea.ticker}`} target="_blank" style="color: var(--text-light); opacity: 0.8;">SEC Filings 📄</a>
              <a href={`https://finance.yahoo.com/quote/${idea.ticker}`} target="_blank" style="color: var(--text-light); opacity: 0.8;">Yahoo Finance 📊</a>
              <a href={`https://www.tradingview.com/symbols/${idea.ticker}/`} target="_blank" style="color: var(--text-light); opacity: 0.8;">TradingView 📈</a>
            </>
          )}
        </div>
    </header>
    
    <hr />

    <section>
        <h2>Thesis Summary</h2>
        <blockquote>{stripMarkdownImages(idea.thesisSummary)}</blockquote>
    </section>

    <section style="margin-top: 2rem;">
      {idea.research && (
        <section style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(255,255,255,0.03)', borderLeft: '4px solid #ccff00', borderRadius: '4px' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: '#ccff00', letterSpacing: '0.05em' }}>🤖 AUTORESEARCH DEEP DIVE</h2>
          <div style={{ fontSize: '0.95rem', lineHeight: '1.6', color: '#ccc', whiteSpace: 'pre-wrap' }}>
            {idea.research}
          </div>
        </section>
      )}

      {/* R2 Report Detail */}
      <h2>Detailed Deep Dive</h2>
        <div dangerouslySetInnerHTML={{ __html: markdownToHtml(idea.thesisContent || 'No deep dive content available.') }} />
    </section>
  </Layout>
);

export const AdminPage: FC = () => (
  <Layout title="Admin | CRITICAL INSIGHT">
    <h1>Admin Dashboard</h1>
    <p>Monitor the background scraper and trigger fresh research.</p>

    <section id="scraper-status" style="border: 1px dashed var(--border); padding: 2rem; margin-top: 2rem;">
      <h2>Scraper Engine 🤖</h2>
      <div id="status-box" style="margin-top: 1rem;">
          <p>Status: <span id="run-state" style="color: var(--accent);">INITIALIZING...</span></p>
          <p>Last Sync: <span id="last-sync">--</span></p>
          <p>Total Insights: <span id="total-ideas" class="accent-data">0</span></p>
          <p>Seeds Checked: <span id="seeds-count">0</span></p>
      </div>
    </section>

    <section style="border: 1px dashed var(--border); padding: 2rem; margin-top: 2rem;">
      <h2>Manual Research</h2>
      <p>Analyze a specific ticker symbol immediately.</p>
      <div style="display: flex; gap: 1rem; margin-top: 1rem;">
          <input 
            type="text" 
            id="symbol" 
            placeholder="TICKER" 
            maxLength={10} 
            spellCheck={false}
            style="flex: 1; text-transform: uppercase;"
          />
          <button id="btn" onclick="sv()">RESEARCH</button>
      </div>
    </section>

    <script dangerouslySetInnerHTML={{ __html: `
      const input = document.getElementById('symbol');
      const btn = document.getElementById('btn');
      
      window.APP = { token: localStorage.getItem('nerd_token') || 'nerd-token-123' };
      
      async function updateStatus() {
        try {
          const res = await fetch('/api/admin/scraper/status?token=' + window.APP.token);
          const data = await res.json();
          document.getElementById('run-state').innerText = data.isRunning ? 'ACTIVE' : 'IDLE';
          document.getElementById('run-state').style.color = data.isRunning ? 'var(--accent)' : 'var(--text-light)';
          document.getElementById('last-sync').innerText = data.lastSync ? new Date(data.lastSync).toLocaleTimeString() : 'Never';
          document.getElementById('total-ideas').innerText = data.stats.totalIdeasFound;
          document.getElementById('seeds-count').innerText = data.stats.seedsChecked;
        } catch(e) {}
      }

      setInterval(updateStatus, 5000);
      updateStatus();
      
      async function sv() {
        const val = input.value.trim().toUpperCase();
        if (!val) return alert('Enter a symbol');
        
        btn.innerText = 'PROCESSING...';
        btn.disabled = true;
        
        try {
          const res = await fetch('/api/admin/generate?token=' + window.APP.token, {
            method: 'POST',
            body: JSON.stringify({ symbol: val }),
            headers: { 'Content-Type': 'application/json' }
          });
          const data = await res.json();
          if (data.success) {
            alert('Research complete!');
            window.location.href = '/';
          } else {
            alert('Error: ' + data.error);
          }
        } catch (e) {
          alert('Network error');
        } finally {
          btn.innerText = 'RESEARCH';
          btn.disabled = false;
        }
      }
      
      input.addEventListener('keypress', (e) => { if(e.key === 'Enter') sv(); });
    `}} />
  </Layout>
);
