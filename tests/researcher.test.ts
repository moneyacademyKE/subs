
import { expect, test, describe, spyOn, mock, afterEach } from "bun:test";
import { deepResearch } from "../src/lib/researcher";

describe("researcher.ts", () => {
    afterEach(() => {
        mock.restore();
    });

    test("should perform deep research successfully", async () => {
        // Mock global fetch
        const originalFetch = global.fetch;
        global.fetch = mock(async (url: string) => {
            if (url.includes("s.jina.ai")) {
                return new Response("Jina search results context...");
            }
            if (url.includes("generativelanguage.googleapis.com")) {
                return new Response(JSON.stringify({
                    candidates: [{ content: { parts: [{ text: "Mocked Deep Research Report" }] } }]
                }));
            }
            return new Response("Not Found", { status: 404 });
        }) as any;

        const report = await deepResearch("AAPL", "Bullish on hardware", "mock-key");
        expect(report).toBeDefined();
        
        global.fetch = originalFetch;
    });

    test("should handle Gemini errors gracefully", async () => {
        const originalFetch = global.fetch;
        global.fetch = mock(async (url: string) => {
            if (url.includes("s.jina.ai")) {
                return new Response("Context");
            }
            if (url.includes("generativelanguage.googleapis.com")) {
                return new Response("Rate Limit", { status: 429 });
            }
            return new Response("Not Found", { status: 404 });
        }) as any;

        const report = await deepResearch("AAPL", "Thesis", "mock-key");
        expect(report).toContain("Deep research interrupted: Gemini Error: 429");

        global.fetch = originalFetch;
    });

    test("should handle missing candidates in Gemini response", async () => {
        const originalFetch = global.fetch;
        global.fetch = mock(async () => {
            return new Response(JSON.stringify({ candidates: [] }));
        }) as any;

        const report = await deepResearch("AAPL", "Thesis", "mock-key");
        expect(report).toBe("Deep research failed to generate content.");

        global.fetch = originalFetch;
    });

    test("should handle fetch throw in deepResearch", async () => {
        const originalFetch = global.fetch;
        global.fetch = mock(async () => {
            throw new Error("Network Down");
        }) as any;

        const report = await deepResearch("AAPL", "Thesis", "mock-key");
        expect(report).toContain("Deep research interrupted: Network Down");

        global.fetch = originalFetch;
    });
});
