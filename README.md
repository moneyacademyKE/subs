# 🧙🏾‍♂️ CRITICAL INSIGHT | AI Investment Intelligence

Critical Insight is a "Discovery Engine" that aggregates high-signal investment ideas from 100+ Substack publications, analyzes them with **Gemini 3.1 Flash-Lite**, and presents them in a minimal, high-performance feed.

**Live Site:** [https://criticalinsight.moecapital.com](https://criticalinsight.moecapital.com)

## 🏗 Architecture (The "Simple" Model)

We follow a strict "Simple" architecture that separates Data, Transformation, and IO.

1.  **Data (S3/R2)**: All investment ideas are aggregated into a single `index.json` blob stored in S3/R2. This is our "Database of Values".
2.  **Transformation (Pure Functions)**: The view logic is a set of pure functions (Hono + JSX) that transform the Data into an HTML Component Tree. 
3.  **IO (Bun + Hono)**: A minimal Bun server handles the HTTP requests and manages the **Background Scraper Engine**.

**Stack:**
-   **Runtime:** [Bun](https://bun.sh) (Speed & Simplicity)
-   **Framework:** [Hono](https://hono.dev) (Standard-focused routing)
-   **Theme:** **Anemone Zola** (Monospace-first, minimalist aesthetic)
-   **Styling:** Classless CSS via `suCSS` variables
-   **AI Analyst:** Google Gemini 3.1 Flash-Lite (via `src/lib/aggregator.ts`)
-   **Storage:** R2/S3 via Bun-native `S3Client`

## 🚀 Activation

### 1. Environment
Copy `.env.example` to `.env` and provide your credentials:
- `GEMINI_API_KEY`: For AI research.
- `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, etc.: For data persistence.

### 2. Development
```bash
# Run the local server with hot reload
bun dev
```

### 3. Background Scraper Engine
The scraper is automatic. Upon server startup, it initializes a **Managed Heartbeat** that checks a random Substack seed every 5 minutes. You can monitor its progress in the **Admin Dashboard**.

## 📂 Project Structure
-   `src/server.tsx`: Main Server Entry & UI Routes.
-   `src/templates.tsx`: Hono JSX Component library.
-   `src/theme.ts`: Anemone Zola theme definitions & CSS.
-   `src/lib/aggregator.ts`: The central intelligence engine (Scraping + Gemini).
-   `src/seeds.ts`: Curated list of high-alpha investment Substack publications.

## 📜 Philosophy (Rich Hickey)
-   **De-complecting**: No client-side state, no complex build steps.
-   **Values over Objects**: The Entire app is a view of an immutable `index.json`.
-   **Transparency**: Admin dashboard reveals the system's "heartbeat".

---
*Maintained by the Rich Hickey Agent*
