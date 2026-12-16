import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type StorageDriver = "r2" | "local";

export interface PresignResult {
  driver: StorageDriver;
  uploadUrl: string;
  method: "PUT";
  storageKey: string;
  publicUrl: string;
  headers: Record<string, string>;
}

const LOCAL_UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

export function getActiveStorageDriver(): StorageDriver {
  const configured = (process.env.STORAGE_DRIVER || "local").toLowerCase();
  if (
    configured === "r2" &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET_NAME &&
    (process.env.R2_ENDPOINT || process.env.R2_ACCOUNT_ID)
  ) {
    return "r2";
  }
  return "local";
}

function createR2Client(): S3Client {
  const endpoint =
    process.env.R2_ENDPOINT ||
    `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  return new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
}

export function getPublicUrlForKey(storageKey: string): string {
  const normalized = storageKey.replace(/\\/g, "/").replace(/^\/+/, "");
  const driver = getActiveStorageDriver();
  if (driver === "r2") {
    const basePublic = (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, "");
    return basePublic ? `${basePublic}/${normalized}` : `/${normalized}`;
  }
  return `/uploads/${normalized}`;
}

export function sanitizeSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 64) || "asset"
  );
}

export function buildStorageKey(params: {
  folder: "models" | "images" | "audio" | "tours" | "raw";
  slug: string;
  fileName: string;
  prefix?: string;
}): string {
  const safeSlug = sanitizeSlug(params.slug);
  const ext = path
    .extname(params.fileName)
    .toLowerCase()
    .replace(/[^.a-z0-9]/g, "");
  const shortHash = crypto.randomBytes(4).toString("hex");
  const tag = params.prefix ? `${sanitizeSlug(params.prefix)}-` : "";
  return `${params.folder}/${safeSlug}/${tag}${shortHash}${ext}`;
}

export async function createUploadPresign(params: {
  storageKey: string;
  contentType: string;
}): Promise<PresignResult> {
  const driver = getActiveStorageDriver();

  if (driver === "r2") {
    const client = createR2Client();
    const bucket = process.env.R2_BUCKET_NAME!;
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: params.storageKey,
      ContentType: params.contentType,
      CacheControl: "public, max-age=31536000, immutable",
    });

    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    return {
      driver: "r2",
      uploadUrl,
      method: "PUT",
      storageKey: params.storageKey,
      publicUrl: getPublicUrlForKey(params.storageKey),
      headers: {
        "Content-Type": params.contentType,
      },
    };
  }

  const encodedKey = encodeURIComponent(params.storageKey);
  return {
    driver: "local",
    uploadUrl: `/api/admin/upload/local?key=${encodedKey}`,
    method: "PUT",
    storageKey: params.storageKey,
    publicUrl: `/uploads/${params.storageKey}`,
    headers: {
      "Content-Type": params.contentType,
    },
  };
}

export async function writeLocalUpload(
  storageKey: string,
  buffer: Buffer
): Promise<string> {
  const normalized = storageKey.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..")) {
    throw new Error("Invalid storage key.");
  }
  const destPath = path.resolve(LOCAL_UPLOAD_ROOT, normalized);
  if (!destPath.startsWith(path.resolve(LOCAL_UPLOAD_ROOT))) {
    throw new Error("Storage path escapes upload root.");
  }

  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.writeFile(destPath, buffer);
  return `/uploads/${normalized}`;
}

/**
 * Server-side direct buffer upload to active storage (Cloudflare R2 or Local Disk).
 * Used for extracted 360° tour files and cached Edge TTS .mp3 files.
 */
export async function uploadBuffer(params: {
  storageKey: string;
  buffer: Buffer;
  contentType: string;
  cacheControl?: string;
}): Promise<string> {
  const normalized = params.storageKey.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..")) {
    throw new Error("Invalid storage key.");
  }

  const driver = getActiveStorageDriver();
  if (driver === "r2") {
    const client = createR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: normalized,
        Body: params.buffer,
        ContentType: params.contentType,
        CacheControl:
          params.cacheControl || "public, max-age=31536000, immutable",
      })
    );
    return getPublicUrlForKey(normalized);
  }

  return writeLocalUpload(normalized, params.buffer);
}

export async function deleteStoredObject(storageKey: string): Promise<void> {
  const normalized = storageKey.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..")) return;

  const driver = getActiveStorageDriver();
  if (driver === "r2") {
    const client = createR2Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: normalized,
      })
    );
    return;
  }

  const destPath = path.resolve(LOCAL_UPLOAD_ROOT, normalized);
  if (!destPath.startsWith(path.resolve(LOCAL_UPLOAD_ROOT))) return;
  await fs.unlink(destPath).catch(() => {});
}

/**
 * Prefix-aware batch deletion for multi-file assets such as extracted 360° tour folders.
 */
export async function deletePrefix(prefix: string): Promise<number> {
  const normalized = prefix
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
  if (!normalized || normalized.includes("..")) return 0;

  const driver = getActiveStorageDriver();
  if (driver === "r2") {
    const client = createR2Client();
    const bucket = process.env.R2_BUCKET_NAME!;
    const keyPrefix = `${normalized}/`;
    let deletedCount = 0;
    let continuationToken: string | undefined;

    do {
      const list = await client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: keyPrefix,
          ContinuationToken: continuationToken,
        })
      );

      const objects = (list.Contents ?? [])
        .map((item) => item.Key)
        .filter((k): k is string => Boolean(k))
        .map((Key) => ({ Key }));

      if (objects.length > 0) {
        await client.send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: { Objects: objects, Quiet: true },
          })
        );
        deletedCount += objects.length;
      }

      continuationToken = list.IsTruncated
        ? list.NextContinuationToken
        : undefined;
    } while (continuationToken);

    return deletedCount;
  }

  const destDir = path.resolve(LOCAL_UPLOAD_ROOT, normalized);
  if (
    !destDir.startsWith(path.resolve(LOCAL_UPLOAD_ROOT)) ||
    destDir === path.resolve(LOCAL_UPLOAD_ROOT)
  ) {
    return 0;
  }
  await fs.rm(destDir, { recursive: true, force: true }).catch(() => {});
  return 1;
}
