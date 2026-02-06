export interface StockPitch {
  id: string; // SHA-256 of the article URL
  ticker: string;
  companyName: string;
  sentiment: "bullish" | "bearish" | "neutral";
  thesis: string;
  catalysts: string[];
  author: string;
  publication: string;
  sourceUrl: string;
  publishedAt: string;
  scrapedAt: string;
}

export interface ScrapingResult {
  url: string;
  success: boolean;
  pitch?: StockPitch;
  error?: string;
}
