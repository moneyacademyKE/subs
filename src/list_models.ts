
const GEMINI_API_KEY = "AIzaSyCLPbiszoHTVek7jJ-RHkCSVqCQ83_Bkd8";

async function listModels() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`;
  try {
    const response = await fetch(url);
    const data = await response.json();
    console.log(JSON.stringify(data, null, 2));
  } catch (e: any) {
    console.error("Error:", e.message);
  }
}

listModels();
