import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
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
  folder: "models" | "images" | "audio" | "tours";
  slug: string;
  fileName: string;
  prefix?: string;
}): string {
  const safeSlug = sanitizeSlug(params.slug);
  const ext = path.extname(params.fileName).toLowerCase().replace(/[^.a-z0-9]/g, "");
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
    const basePublic = (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, "");
    const publicUrl = basePublic
      ? `${basePublic}/${params.storageKey}`
      : `/${params.storageKey}`;

    return {
      driver: "r2",
      uploadUrl,
      method: "PUT",
      storageKey: params.storageKey,
      publicUrl,
      headers: {
        "Content-Type": params.contentType,
      },
    };
  }

  // Local disk fallback for development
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
  // Prevent directory traversal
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

export async function deleteStoredObject(storageKey: string): Promise<void> {
  const driver = getActiveStorageDriver();
  if (driver === "r2") {
    const client = createR2Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: storageKey,
      })
    );
    return;
  }

  const normalized = storageKey.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..")) return;
  const destPath = path.resolve(LOCAL_UPLOAD_ROOT, normalized);
  if (!destPath.startsWith(path.resolve(LOCAL_UPLOAD_ROOT))) return;
  await fs.unlink(destPath).catch(() => {});
}
