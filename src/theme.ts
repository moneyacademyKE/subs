export const anemoneTheme = `
:root {
  --sans-font: -apple-system, BlinkMacSystemFont, "Avenir Next", Avenir,
    "Nimbus Sans L", Roboto, "Noto Sans", "Segoe UI", Arial, Helvetica,
    "Helvetica Neue", sans-serif;
  --mono-font: "Menlo", "Monaco", "Cascadia Code", "Ubuntu Mono", "Andale Mono", monospace;
  --standard-border-radius: 4px;

  /* Anemone Dark Palette */
  --bg: #222529;
  --bg-light: #2d3136;
  --text: #D6D6D6;
  --text-light: #888888;
  --accent: #78B6AD; /* Teal */
  --accent-light: #87C9E5;
  --accent-text: #222529;
  --border: #464949;
  --link: #E2AEA2; /* Peach */
}

/* Global Classless Styles (suCSS inspired) */
html {
  color-scheme: dark;
  font-family: var(--mono-font);
  scroll-behavior: smooth;
  background-color: var(--bg);
  color: var(--text);
  line-height: 1.5;
}

body {
  min-height: 100vh;
  margin: 0;
  display: grid;
  grid-template-columns: 1fr min(48rem, 90%) 1fr;
  grid-template-rows: auto 1fr auto;
  padding: 2rem 0;
}

body > * {
  grid-column: 2;
}

header, main, footer {
  margin-bottom: 2rem;
}

h1, h2, h3, h4, h5, h6 {
  line-height: 1.2;
  margin: 1.5rem 0 1rem 0;
  color: var(--text);
}

h1::before, h2::before, h3::before {
  content: "# ";
  color: var(--accent);
  font-weight: normal;
}

a {
  color: var(--link);
  text-decoration: none;
  transition: all 0.2s ease;
}

a:hover {
  background-color: var(--link);
  color: var(--bg);
}

ul {
  list-style: none;
  padding-left: 0;
}

li {
  margin-bottom: 0.5rem;
  position: relative;
}

ul li::before {
  content: "» ";
  color: var(--accent);
}

ul li:hover::before {
  content: "# ";
  color: var(--link);
}

blockquote {
  margin: 1rem 0;
  padding-left: 1rem;
  border-left: 4px solid var(--accent);
  font-style: italic;
  color: var(--text-light);
}

code, pre {
  font-family: var(--mono-font);
  background-color: var(--bg-light);
  border-radius: var(--standard-border-radius);
}

pre {
  padding: 1rem;
  overflow-x: auto;
  border: 1px solid var(--border);
}

table {
  width: 100%;
  border-collapse: collapse;
  margin: 1rem 0;
}

th, td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
}

th {
  color: var(--accent);
}

hr {
  border: 0;
  border-top: 1px dashed var(--accent);
  margin: 2rem 0;
}

/* Forms & Buttons */
input, textarea, button {
  font-family: inherit;
  font-size: 1rem;
  padding: 0.5rem 0.75rem;
  background: var(--bg-light);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: var(--standard-border-radius);
}

button {
  background-color: var(--accent);
  color: var(--accent-text);
  border: none;
  cursor: pointer;
  font-weight: bold;
}

button:hover {
  background-color: var(--accent-light);
}

footer {
  font-size: 0.8rem;
  color: var(--text-light);
  text-align: center;
  border-top: 1px dashed var(--border);
  padding-top: 2rem;
}

/* Scrollbar */
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-thumb { background: var(--accent); }
::-webkit-scrollbar-track { background: var(--bg-light); }
`;
