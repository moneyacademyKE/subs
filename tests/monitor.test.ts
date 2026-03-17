
import { expect, test, describe, spyOn } from "bun:test";
import { checkIntegrity } from "../src/lib/monitor";
import * as fs from "fs";
import { join } from "path";

describe("monitor.ts", () => {
    test("should identify broken ideas and orphaned temp files", async () => {
        // We'll rely on the existing data for now, but in a real de-complected system
        // we should mock the filesystem entirely.
        const report = await checkIntegrity();
        expect(report).toHaveProperty("totalFiles");
        expect(report).toHaveProperty("brokenIdeas");
        expect(report).toHaveProperty("orphanedTempFiles");
    });

    test("should handle orphaned temp files", async () => {
        const spyReaddir = spyOn(fs, "readdirSync").mockImplementation(() => ["_temp.json"] as any);
        const spyUnlink = spyOn(fs, "unlinkSync").mockImplementation(() => {});
        
        try {
            const report = await checkIntegrity();
            expect(report.orphanedTempFiles).toContain(join("./data/ideas", "_temp.json"));
            expect(spyUnlink).toHaveBeenCalled();
        } finally {
            spyReaddir.mockRestore();
            spyUnlink.mockRestore();
        }
    });

    test("should handle unlink failures", async () => {
        const spyReaddir = spyOn(fs, "readdirSync").mockImplementation(() => ["_temp.json"] as any);
        const spyUnlink = spyOn(fs, "unlinkSync").mockImplementation(() => { throw new Error("Busy") });
        const spyConsole = spyOn(console, "error").mockImplementation(() => {});

        try {
            await checkIntegrity();
            expect(spyConsole).toHaveBeenCalled();
        } finally {
            spyReaddir.mockRestore();
            spyUnlink.mockRestore();
            spyConsole.mockRestore();
        }
    });

    test("should handle corrupted JSON", async () => {
        const spyReaddir = spyOn(fs, "readdirSync").mockImplementation(() => ["corrupt.json"] as any);
        const spyRead = spyOn(fs, "readFileSync").mockImplementation(() => Buffer.from("not json") as any);
        
        try {
            const report = await checkIntegrity();
            expect(report.brokenIdeas[0].ticker).toBe("CORRUPTED");
        } finally {
            spyReaddir.mockRestore();
            spyRead.mockRestore();
        }
    });

    test("should handle missing directory gracefully", async () => {
        const spy = spyOn(fs, "readdirSync").mockImplementation(() => { 
            throw new Error("Disk Full"); 
        });
        
        try {
            const report = await checkIntegrity();
            expect(report.brokenIdeas.length).toBe(0);
        } finally {
            spy.mockRestore();
        }
    });
});
