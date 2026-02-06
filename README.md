# 🧙🏾‍♂️ Subs | AI Investment Aggregator

Subs is a "Discovery Engine" that aggregates high-signal investment ideas from Substack, analyzes them with AI (Gemini), and presents them in a minimal, high-performance feed.

**Live Site:** [https://subs.moecapital.com](https://subs.moecapital.com)

## 🏗 Architecture (The "Hickey Model")

We follow a strict "Simple" architecture that separates Data, Transformation, and IO.

1.  **Data (R2)**: All investment ideas are aggregated into a single `index.json` blob stored in Cloudflare R2 (`bouncer-store`). This is our "Database of Values".
2.  **Transformation (Pure Functions)**: The view logic is a set of pure functions (Hono + JSX) that transform the Data into an HTML Component Tree.
3.  **IO (Hono)**: A minimal Cloudflare Worker handles the HTTP request, fetches the Data, runs the Transformation, and streams the Response.

**Stack:**
-   **Runtime:** Cloudflare Workers
-   **Framework:** Hono (Minimal Web Standards)
-   **Templating:** `hono/jsx` (Type-safe HTML generation)
-   **Storage:** Cloudflare R2
-   **AI Analyst:** Google Gemini 2.0 Flash (via `src/aggregator.ts`)

## 🚀 Usage

### 1. Development
```bash
# Run the local worker (live reload)
npm run dev
# OR
npx wrangler dev
```

### 2. Aggregation Pipeline
To populate the data, you run the aggregator script. This fetches posts, analyzes them with Gemini, and updates R2.
```bash
# Set your Gemini API Key
export GEMINI_API_KEY="your_key_here"

# Run the aggregator
bun run src/aggregator.ts
```

### 3. Deployment
```bash
# Deploy to Cloudflare Network
npm run deploy
# OR
npx wrangler deploy
```

## 📂 Project Structure
-   `src/worker.tsx`: Main Application Entry. The entire HTTP/View logic (~100 lines).
-   `src/aggregator.ts`: The background process that "feeds" the application.
-   `src/profiler.ts`: Gemini prompts and analysis logic.
-   `src/seeds.ts`: List of 500+ high-signal Substack URLs.

## 📜 Philosophy
-   **No Client-Side JS**: The site functions entirely with standard HTML/CSS.
-   **No Complex Build Steps**: It's just TypeScript functions.
-   **Value-Oriented**: The "Application" is really just a view over the `index.json` Value.
