export const ANEMONE_THEME_CSS = `
/* Exo-inspired Theme for Subs */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');

/* 1. Reset & Base */
* { box-sizing: border-box; margin: 0; padding: 0; }
body { 
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    line-height: 1.6; 
    color: #333; 
    background-color: #f7f7f7;
    padding: 20px;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
}

/* 2. Layout & Containers */
.container {
    background-color: white;
    padding: 40px;
    border-radius: 12px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
    max-width: 800px;
    width: 100%;
    margin-top: 2rem;
}

#nav-bar {
    width: 100%;
    max-width: 800px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 0;
    margin-bottom: 1rem;
}

#nav-bar a {
    color: #666;
    text-decoration: none;
    font-weight: 600;
    font-size: 0.9rem;
    transition: color 0.2s ease;
}

#nav-bar a:hover {
    color: #000;
}

/* 3. Typography */
h1, h2, h3 {
    color: #1a1a1a;
    font-weight: 700;
    margin-bottom: 0.5em;
}

h1 { font-size: 2.5rem; letter-spacing: -0.02em; }
h2 { font-size: 1.8rem; margin-top: 1.5em; border-bottom: 1px solid #eee; padding-bottom: 0.5rem; }
h3 { font-size: 1.3rem; margin-top: 1.2em; }

p { margin-bottom: 1em; }

a {
    color: #007bff;
    text-decoration: none;
}

a:hover {
    text-decoration: underline;
}

/* 4. Components */
.title-list {
    list-style: none;
    margin-top: 1rem;
}

.title-list li {
    margin-bottom: 2rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid #f0f0f0;
}

.title-list li:last-child {
    border-bottom: none;
}

.idea-title {
    font-size: 1.4rem;
    font-weight: 700;
    color: #1a1a1a !important;
    display: block;
    margin-bottom: 0.5rem;
}

.meta {
    font-size: 0.85rem;
    color: #888;
    margin-bottom: 1rem;
    display: flex;
    gap: 0.75rem;
    align-items: center;
}

.accent-data {
    color: #ff3b30;
    font-weight: 600;
}

blockquote {
    background-color: #f0f0f0;
    padding: 1.2rem;
    border-radius: 8px;
    font-style: italic;
    color: #444;
    margin: 1.5rem 0;
    border: none;
}

footer {
    width: 100%;
    max-width: 800px;
    text-align: center;
    padding: 2rem 0;
    color: #888;
    font-size: 0.85rem;
}

/* Theme Toggle (Minimalist for Exo) */
.theme-toggle {
    cursor: pointer;
    opacity: 0.5;
    transition: opacity 0.2s ease;
}

.theme-toggle:hover {
    opacity: 1;
}

.icon {
    width: 1.2rem;
    height: 1.2rem;
}
`;
