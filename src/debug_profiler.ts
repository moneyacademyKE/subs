
const GEMINI_API_KEY = "AIzaSyCLPbiszoHTVek7jJ-RHkCSVqCQ83_Bkd8";

async function getStockIdeaCountDebug(content: string): Promise<void> {
  const prompt = `
    Analyze the following Substack post content. 
    Count the number of distinct stock ideas (tickers / company pitches) mentioned.
    A stock idea should be a specific company that the author is discussing as an investment opportunity or specific analysis.
    Return ONLY the integer count.

    CONTENT:
    ${content.substring(0, 10000)}
  `;

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`;
  
  try {
    const response = await fetch(geminiUrl, {
      method: "POST",
      // ... same headers ...
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });
    // ...
    const data = await response.json() as any;
    console.log("--- RAW GEMINI RESPONSE ---");
    console.log(JSON.stringify(data, null, 2));
    // ...
  } catch (e: any) {
    console.error("Error:", e.message);
  }
}

async function debugSinglePost() {
  // MOCK CONTENT to test Gemini independent of Jina Rate Limits
  const content = `
    This is a post about AMD. 
    We believe AMD is a great buy at $260. 
    The company is undervalued compared to NVDA.
    We also like INTEL as a turnaround play, but it's risky.
    Price target for AMD is $500.
  `;
  
  console.log("--- MOCK CONTENT ---");
  console.log(content);
  
  await getStockIdeaCountDebug(content);
}

debugSinglePost();
