export interface Idea {
  id: string;
  ticker: string;
  companyName: string;
  thesisSummary: string;
  thesisContent?: string;
  originalLink: string;
  author: string;
  publishedDate: string;
  industry?: string;
  tags?: string[];
  research?: string; // Phase 9: AutoResearch Deep Dive
  hash?: string;
}

export interface ScrapingResult {
  url: string;
  success: boolean;
  idea?: Idea;
  error?: string;
}
