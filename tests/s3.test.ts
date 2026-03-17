
import { expect, test, describe, mock } from "bun:test";
import { s3, createS3 } from "../src/lib/s3";

describe("s3.ts", () => {
    test("should have defined protocol methods", () => {
        expect(s3).toHaveProperty("file");
        expect(s3).toHaveProperty("write");
    });

    test("should use local filesystem by default (mock mode)", async () => {
        const localS3 = createS3({});
        const path = "test-file.json";
        const content = { hello: "world" };
        await localS3.write(path, JSON.stringify(content));
        
        const file = localS3.file(path);
        const data = await file.json();
        expect(data).toEqual(content);
    });

    test("should use S3Client when credentials provided", () => {
        const s3Provider = createS3({
            endpoint: "http://localhost:8080",
            accessKeyId: "test",
            secretAccessKey: "test"
        });
        
        // In Bun, S3Client instances have a specific structure
        expect(s3Provider.constructor.name).toBe("S3Client");
    });
});
