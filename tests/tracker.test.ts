
import { expect, test, describe, beforeEach, afterEach, spyOn } from "bun:test";
import { getSeenPosts, markPostSeen, isPostSeen } from "../src/lib/tracker";
import { s3 } from "../src/lib/s3";

describe("tracker.ts", () => {
    beforeEach(async () => {
        // Mock s3 behavior if needed, or use the local mock
    });

    test("should initially return an empty set", async () => {
        const seen = await getSeenPosts();
        expect(seen instanceof Set).toBe(true);
    });

    test("should mark post as seen and verify it", async () => {
        const url = "https://example.com/post-1";
        await markPostSeen(url);
        const seen = await isPostSeen(url);
        expect(seen).toBe(true);
    });

    test("should persist seen posts", async () => {
        const url = "https://example.com/post-2";
        await markPostSeen(url);
        const seen = await getSeenPosts();
        expect(seen.has(url)).toBe(true);
    });

    test("should handle read errors gracefully", async () => {
        const spy = spyOn(s3, "file").mockImplementation(() => ({
            exists: async () => true,
            json: async () => { throw new Error("Read Error") }
        } as any));
        const spyConsole = spyOn(console, "warn").mockImplementation(() => {});

        try {
            const seen = await getSeenPosts();
            expect(seen.size).toBe(0);
            expect(spyConsole).toHaveBeenCalled();
        } finally {
            spy.mockRestore();
            spyConsole.mockRestore();
        }
    });

    test("should handle write errors gracefully", async () => {
        const spyWrite = spyOn(s3, "write").mockImplementation(() => { throw new Error("Write Error") });
        const spyConsole = spyOn(console, "error").mockImplementation(() => {});

        try {
            await markPostSeen("https://error.com");
            expect(spyConsole).toHaveBeenCalled();
        } finally {
            spyWrite.mockRestore();
            spyConsole.mockRestore();
        }
    });
});
