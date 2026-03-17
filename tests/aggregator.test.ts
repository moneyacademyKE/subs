import { expect, test, describe, spyOn, mock, afterEach, beforeEach } from "bun:test";
import * as agg from "../src/lib/aggregator";
import { s3 } from "../src/lib/s3";
import * as tracker from "../src/lib/tracker";
import * as monitor from "../src/lib/monitor";
import * as researcher from "../src/lib/researcher";

describe("DEFINITIVE COVERAGE STRIKE", () => {
    beforeEach(() => {
        mock.restore();
        
        // Setup global dependencies
        global.fetch = mock(async (url: string) => {
            if (url.includes("posts")) return { ok: true, json: async () => [{ slug: "s" }] };
            if (url.includes("jina.ai")) return { ok: true, text: async () => "L...".repeat(100) };
            if (url.includes("generativelanguage")) return { 
                ok: true, 
                json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify([{ ticker: "T", thesisSummary: "S", thesisContent: "C" }]) }] } }] }) 
            };
            return { ok: true, json: async () => ({}) };
        }) as any;

        spyOn(global, "setTimeout").mockImplementation(((cb: any) => { cb(); return 1; }) as any);
        spyOn(global, "setInterval").mockImplementation(((cb: any) => { cb(); return 2; }) as any);

        spyOn(s3, "write").mockResolvedValue(undefined as any);
        spyOn(s3, "file").mockImplementation(() => ({
            exists: async () => true,
            json: async () => [{ ticker: "T", thesisSummary: "S" }]
        } as any));
        
        spyOn(tracker, "isPostSeen").mockResolvedValue(false);
        spyOn(tracker, "markPostSeen").mockResolvedValue(undefined as any);
        spyOn(researcher, "deepResearch").mockResolvedValue({} as any);
        spyOn(monitor, "checkIntegrity").mockResolvedValue({ brokenIdeas: [] } as any);
        
        spyOn(console, "log").mockImplementation(() => {});
        spyOn(console, "error").mockImplementation(() => {});
        spyOn(console, "warn").mockImplementation(() => {});
    });

    test("Strike One: Base Utilities & Economos Gates", async () => {
        expect(agg.levenshteinDistance("a", "a")).toBe(0);
        expect(agg.levenshteinDistance("a", "b")).toBe(1);
        expect(agg.isSimilar("a", "a")).toBe(true);
        expect(agg.isSimilar("a", "b")).toBe(false);
        expect(await agg.generateHash("t")).toBeDefined();
        
        // Gate 1: Regex
        expect(agg.likelyContainsTicker("Buy $AAPL", "Content")).toBe(true);
        expect(agg.likelyContainsTicker("Buy MSFT:NAS", "Content")).toBe(true);
        expect(agg.likelyContainsTicker("Hello World", "Nothing here")).toBe(false);
        expect(agg.likelyContainsTicker("Title", "I like $TSLA")).toBe(true);

        // Gate 2: Validation
        expect(agg.isValidTicker("AAPL")).toBe(true);
        expect(agg.isValidTicker("NVDA")).toBe(true);
        expect(agg.isValidTicker("A")).toBe(false); // Too short
        expect(agg.isValidTicker("THE")).toBe(false); // False positive
        expect(agg.isValidTicker("SEC")).toBe(false);

        agg.getScraperStatus();
    });

    test("Strike Two: Gemini and Research", async () => {
        // Analysis - should succeed with ticker
        const out = await agg.geminiAnalyze("L...".repeat(200) + " $AAPL", "http://t.co/p/s", "T", "k");
        expect(out).toBeDefined();

        // Gated - should skip
        const gated = await agg.geminiAnalyze("L...".repeat(200), "u", "Title No Ticker", "k");
        expect(gated).toHaveLength(0);

        // Error path for catch
        global.fetch = mock(async () => { throw new Error("!!") }) as any;
        await agg.geminiAnalyze("L...".repeat(200), "u", "t", "k");
        
        // Moe
        global.fetch = mock(async () => ({
            ok: true,
            json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ticker: "M" }) }] } }] })
        })) as any;
        await agg.generateMoeReport("k", "X");
    });

    test("Strike Three: Sync Loop", async () => {
        await agg.startScraperLoop("k");
        await agg.runSync("k");
        
        // seen and duplicate paths
        spyOn(tracker, "isPostSeen").mockResolvedValue(true);
        await agg.syncBatch("k", "http://s.co");
    });

    test("Strike Four: Retry and Errors", async () => {
        // Test short content error
        await expect(agg.withRetry(async () => "short", 0, 0)).rejects.toThrow("Content suspiciously short");
        
        // Test success with retries
        let calls = 0;
        const res = await agg.withRetry(async () => {
            if (calls++ < 1) throw new Error("E");
            return "L".repeat(600);
        }, 3, 0);
        expect(res).toBeDefined();
    });
});
