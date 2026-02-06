import { StockPitch, ScrapingResult } from "./types";

export class SubstackScraper {
  constructor(private geminiApiKey: string) {}

  /**
   * Discovers financial Substacks. 
   * For now, starts with a curated list to avoid complex crawling.
   */
  async discoverSubstacks(): Promise<string[]> {
    return [
      "https://valueinvestorinsight.substack.com",
      "https://youngmoney.substack.com",
      "https://netinterest.substack.com",
      "https://libertyrpf.com",
      "https://overlookedalpha.substack.com",
      "https://thetranscript.substack.com",
      "https://neckar.substack.com"
    ];
  }

  /**
   * Fetches latest posts from a Substack URL using Jina Reader.
   */
  async getLatestPostUrls(substackUrl: string): Promise<string[]> {
    const readerUrl = `https://r.jina.ai/${substackUrl}`;
    const response = await fetch(readerUrl);
    const text = await response.text();
    
    // Simple heuristic: look for links that look like posts
    const postUrls = new Set<string>();
    const matches = text.matchAll(/https?:\/\/[a-zA-Z0-9-.]+\/p\/[a-zA-Z0-9-]+/g);
    for (const match of matches) {
      postUrls.add(match[0]);
    }
    return Array.from(postUrls).slice(0, 3); // Just latest 3
  }

  /**
   * Scrapes a specific post and extracts a pitch using Gemini.
   */
  async scrapePost(postUrl: string): Promise<ScrapingResult> {
    try {
      const readerUrl = `https://r.jina.ai/${postUrl}`;
      const response = await fetch(readerUrl);
      const content = await response.text();

      const pitch = await this.extractPitchWithGemini(content, postUrl);
      
      if (!pitch) {
        return { url: postUrl, success: false, error: "No stock pitch found in content" };
      }

      return { url: postUrl, success: true, pitch };
    } catch (e: any) {
      return { url: postUrl, success: false, error: e.message };
    }
  }

  private async extractPitchWithGemini(content: string, url: string): Promise<StockPitch | null> {
    const prompt = `
      Extract a stock pitch from the following Substack article content.
      If the article is NOT a stock pitch (e.g., general market news, educational, personal update), return null.
      
      Structure the output as JSON with the following fields:
      - ticker (e.g., AAPL)
      - companyName (e.g., Apple Inc.)
      - sentiment (bullish, bearish, or neutral)
      - thesis (a concise summary of why this is a good/bad investment)
      - catalysts (a list of upcoming events that could move the price)
      - author
      - publication
      - publishedAt (ISO date string if found)

      CONTENT:
      ${content.substring(0, 30000)} // Truncate to stay within context limits
    `;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.geminiApiKey}`;
    
    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          response_mime_type: "application/json",
        }
      })
    });

    const data = await response.json() as any;
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!resultText || resultText === "null") return null;

    try {
      const parsed = JSON.parse(resultText);
      return {
        ...parsed,
        id: await this.hashUrl(url),
        sourceUrl: url,
        scrapedAt: new Date().toISOString()
      };
    } catch {
      return null;
    }
  }

  private async hashUrl(url: string): Promise<string> {
    const msgUint8 = new TextEncoder().encode(url);
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  }
}
