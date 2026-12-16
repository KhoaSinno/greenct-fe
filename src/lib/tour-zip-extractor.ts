import path from "path";
import AdmZip from "adm-zip";
import { getPublicUrlForKey, sanitizeSlug, uploadBuffer } from "./storage";

const ALLOWED_EXTENSIONS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".glb": "model/gltf-binary",
};

const MAX_FILES = 15_000;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 500 * 1024 * 1024; // 500 MB
const UPLOAD_CONCURRENCY = 16;

export interface ExtractedTourResult {
  tourStoragePrefix: string;
  tourEntryUrl: string;
  fileCount: number;
  totalBytes: number;
}

function normalizeEntryName(raw: string): string {
  return raw.replace(/\\/g, "/");
}

function isUnsafeZipPath(name: string): boolean {
  if (!name) return true;
  if (name.startsWith("/") || name.startsWith("\\")) return true;
  if (/^[a-zA-Z]:/.test(name)) return true;
  const parts = name.split("/");
  if (parts.some((p) => p === "..")) return true;
  if (name.includes("\0")) return true;
  return false;
}

/**
 * Safely validates, extracts, and uploads a 360° HTML5 tour .zip package
 * (Pano2VR / krpano / 3DVista) into StorageAdapter under `tours/<slug>/v<ts>/`.
 */
export async function extractAndUploadTourZip(params: {
  zipBuffer: Buffer;
  slug: string;
}): Promise<ExtractedTourResult> {
  // Verify ZIP magic bytes ("PK")
  if (
    params.zipBuffer.byteLength < 4 ||
    params.zipBuffer[0] !== 0x50 ||
    params.zipBuffer[1] !== 0x4b
  ) {
    throw new Error("File tải lên không đúng định dạng .zip hợp lệ.");
  }

  const zip = new AdmZip(params.zipBuffer);
  const rawEntries = zip.getEntries();

  const fileEntries: { relPath: string; entry: AdmZip.IZipEntry; contentType: string }[] = [];
  let totalUncompressed = 0;

  for (const entry of rawEntries) {
    if (entry.isDirectory) continue;

    const normalized = normalizeEntryName(entry.entryName);
    // Skip macOS metadata junk
    if (
      normalized.startsWith("__MACOSX/") ||
      normalized.endsWith("/.DS_Store") ||
      normalized === ".DS_Store"
    ) {
      continue;
    }

    // 1. Zip-Slip protection
    if (isUnsafeZipPath(normalized)) {
      throw new Error(
        `Phát hiện đường dẫn không an toàn (Zip-Slip) trong gói .zip: ${entry.entryName}`
      );
    }

    // 2. Extension whitelist
    const ext = path.extname(normalized).toLowerCase();
    const contentType = ALLOWED_EXTENSIONS[ext];
    if (!contentType) {
      throw new Error(
        `Gói .zip chứa file không được phép (${ext || normalized}). Chỉ cho phép tài nguyên web/tour 360° tĩnh.`
      );
    }

    // 3. Zip-bomb limits
    if (fileEntries.length >= MAX_FILES) {
      throw new Error(`Gói .zip vượt quá giới hạn ${MAX_FILES} file.`);
    }
    const entrySize = entry.header.size || 0;
    totalUncompressed += entrySize;
    if (totalUncompressed > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw new Error("Dung lượng sau giải nén vượt quá giới hạn 500 MB.");
    }

    fileEntries.push({ relPath: normalized, entry, contentType });
  }

  if (fileEntries.length === 0) {
    throw new Error("Gói .zip không chứa file hợp lệ nào.");
  }

  // 4. Strip redundant single top-level wrapper folder if present
  const firstSegments = new Set(
    fileEntries.map((f) => {
      const idx = f.relPath.indexOf("/");
      return idx === -1 ? "" : f.relPath.slice(0, idx);
    })
  );

  let strippedFiles = fileEntries;
  if (firstSegments.size === 1) {
    const onlyPrefix = Array.from(firstSegments)[0];
    if (onlyPrefix) {
      strippedFiles = fileEntries.map((f) => ({
        ...f,
        relPath: f.relPath.slice(onlyPrefix.length + 1),
      }));
    }
  }

  // 5. Locate index.html entry point
  const indexEntry =
    strippedFiles.find((f) => f.relPath.toLowerCase() === "index.html") ||
    strippedFiles.find((f) => f.relPath.toLowerCase().endsWith("/index.html"));

  if (!indexEntry) {
    throw new Error(
      "Không tìm thấy file index.html trong gói Tour 360°. Hãy kiểm tra lại gói xuất HTML5 từ Pano2VR / krpano."
    );
  }

  const safeSlug = sanitizeSlug(params.slug);
  const versionTag = `v${Date.now()}`;
  const tourStoragePrefix = `tours/${safeSlug}/${versionTag}`;

  // 6. Concurrent batch upload to active StorageAdapter (R2 or Local Disk)
  let actualBytes = 0;
  let cursor = 0;

  async function worker() {
    while (cursor < strippedFiles.length) {
      const idx = cursor++;
      const item = strippedFiles[idx];
      const data = item.entry.getData();
      actualBytes += data.byteLength;
      const storageKey = `${tourStoragePrefix}/${item.relPath}`;
      const isHtml =
        item.relPath.toLowerCase().endsWith(".html") ||
        item.relPath.toLowerCase().endsWith(".xml");
      await uploadBuffer({
        storageKey,
        buffer: data,
        contentType: item.contentType,
        cacheControl: isHtml
          ? "public, max-age=3600, must-revalidate"
          : "public, max-age=31536000, immutable",
      });
    }
  }

  const workers = Array.from(
    { length: Math.min(UPLOAD_CONCURRENCY, strippedFiles.length) },
    () => worker()
  );
  await Promise.all(workers);

  const entryKey = `${tourStoragePrefix}/${indexEntry.relPath}`;
  const tourEntryUrl = getPublicUrlForKey(entryKey);

  return {
    tourStoragePrefix,
    tourEntryUrl,
    fileCount: strippedFiles.length,
    totalBytes: actualBytes,
  };
}
