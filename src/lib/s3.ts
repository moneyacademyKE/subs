import { S3Client } from "bun";

export function createS3(config: {
  bucket?: string;
  endpoint?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
}) {
  const { bucket = "bouncer-store", endpoint, accessKeyId, secretAccessKey } = config;
  const hasS3 = endpoint && accessKeyId && secretAccessKey;

  return hasS3
    ? new S3Client({
        bucket,
        endpoint,
        accessKeyId,
        secretAccessKey,
      })
    : {
        // Mock S3Client behavior for local filesystem
        file: (path: string) => Bun.file(`./data/${path}`),
        write: (path: string, content: any) => Bun.write(`./data/${path}`, content),
      } as any;
}

export const s3 = createS3({
  bucket: process.env.R2_BUCKET_NAME,
  endpoint: process.env.R2_ENDPOINT,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
});

/**
 * Rich Hickey: "Standardize the protocol, not the provider."
 * Using the S3 standard via Bun's native client de-complects us from 
 * Cloudflare-specific SDKs or CLI tools.
 */
