import { Idea } from "../types";
import { geminiAnalyze } from "./aggregator";

/**
 * Karpathy-style AutoResearch Agent.
 * Objective: Validate investment theses by gathering external context (SEC, News, Competitors).
 */

export async function deepResearch(ticker: string, originalThesis: string, apiKey: string): Promise<string> {
  console.log(`[AutoResearch] Starting deep-dive for ${ticker}...`);

  try {
    // 1. Search for recent context (Karpathy Pattern: Search -> Select -> Fetch)
    // We'll use Jina Search to get a clean markdown summary of recent news/filings
    const searchUrl = `https://s.jina.ai/${ticker}+stock+investment+analysis+recent+filings`;
    const searchRes = await fetch(searchUrl, {
      headers: { "Accept": "text/event-stream" } // Jina Search often prefers stream or text
    });
    
    const context = await searchRes.text();
    
    // 2. Reason and Validate
    const prompt = `
      You are an Expert Investment Researcher.
      
      ORIGINAL THESIS for ${ticker}:
      ${originalThesis}
      
      EXTERNAL CONTEXT GATHERED:
      ${context.substring(0, 30000)}
      
      TASK:
      1. Validate the original thesis. Is it supported by the latest data?
      2. Identify any "Counter-Thesis" points (risks).
      3. Look for recent SEC filings or significant news events.
      
      Provide a concise "Deep Research" update in Markdown.
      Focus on facts and analytical rigor. No marketing fluff.
    `;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${apiKey}`;
    
    const response = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    if (!response.ok) throw new Error(`Gemini Error: ${response.status}`);
    
    const data = await response.json() as any;
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "Deep research failed to generate content.";

  } catch (e) {
    console.error(`[AutoResearch] Error researching ${ticker}:`, e);
    return `Deep research interrupted: ${e instanceof Error ? e.message : String(e)}`;
  }
}
