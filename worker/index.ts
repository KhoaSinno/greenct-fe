import fs from "fs/promises";
import os from "os";
import path from "path";
import crypto from "crypto";
import { spawn } from "child_process";
import { PrismaClient, Prisma } from "@prisma/client";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import {
  getActiveStorageDriver,
  sanitizeSlug,
  uploadBuffer,
} from "../src/lib/storage";

const prisma = new PrismaClient();
const POLL_INTERVAL_MS = Number(process.env.WORKER_POLL_INTERVAL_MS || 4000);
const JOB_TIMEOUT_MS = 60_000;
const STUCK_JOB_MS = 3 * 60_000;
const LOCAL_UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");
const BLENDER_BIN = process.env.BLENDER_BIN || "blender";
const CONVERT_SCRIPT = path.join(
  process.cwd(),
  "worker",
  "scripts",
  "convert_3d.py"
);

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

async function downloadSourceToFile(
  storageKey: string,
  destPath: string
): Promise<void> {
  const normalized = storageKey.replace(/\\/g, "/").replace(/^\/+/, "");
  const driver = getActiveStorageDriver();

  if (driver === "r2") {
    const client = createR2Client();
    const res = await client.send(
      new GetObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: normalized,
      })
    );
    if (!res.Body) throw new Error("Empty R2 object body.");
    const bytes = await res.Body.transformToByteArray();
    await fs.writeFile(destPath, Buffer.from(bytes));
    return;
  }

  const localPath = path.resolve(LOCAL_UPLOAD_ROOT, normalized);
  if (!localPath.startsWith(path.resolve(LOCAL_UPLOAD_ROOT))) {
    throw new Error("Invalid local source path.");
  }
  await fs.copyFile(localPath, destPath);
}

async function runBlender(params: {
  inputPath: string;
  glbPath: string;
  usdzPath: string;
  autoGround: boolean;
}): Promise<{
  triangles: number;
  dimensions: string;
  hasTextures: boolean;
  usdzExported: boolean;
  warnings: string[];
}> {
  return new Promise((resolve, reject) => {
    const args = [
      "--background",
      "--python",
      CONVERT_SCRIPT,
      "--",
      "--input",
      params.inputPath,
      "--glb",
      params.glbPath,
      "--usdz",
      params.usdzPath,
    ];
    if (params.autoGround) args.push("--auto-ground");

    const proc = spawn(BLENDER_BIN, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      proc.kill("SIGKILL");
    }, JOB_TIMEOUT_MS);

    proc.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
    });

    proc.on("error", (err) => {
      clearTimeout(timer);
      reject(new Error(`Failed to launch Blender (${BLENDER_BIN}): ${err.message}`));
    });

    proc.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error("Blender conversion timed out after 60 seconds."));
        return;
      }
      if (code !== 0) {
        reject(
          new Error(
            `Blender exited with code ${code}: ${stderr.slice(-1200) || stdout.slice(-800)}`
          )
        );
        return;
      }

      const marker = "CONVERT_RESULT_JSON:";
      const line = stdout
        .split(/\r?\n/)
        .find((l) => l.startsWith(marker));
      if (!line) {
        reject(new Error("Blender finished but produced no diagnostics JSON."));
        return;
      }

      try {
        resolve(JSON.parse(line.slice(marker.length)));
      } catch {
        reject(new Error("Failed to parse Blender diagnostics JSON."));
      }
    });
  });
}

async function recoverStuckJobs() {
  const cutoff = new Date(Date.now() - STUCK_JOB_MS);
  const res = await prisma.conversionJob.updateMany({
    where: {
      status: "PROCESSING",
      startedAt: { lt: cutoff },
    },
    data: {
      status: "FAILED",
      errorLog: "Worker restarted or timed out while processing this job.",
      finishedAt: new Date(),
    },
  });
  if (res.count > 0) {
    console.warn(`[Worker] Recovered ${res.count} stuck PROCESSING job(s).`);
  }
}

async function processNextJob(): Promise<boolean> {
  const job = await prisma.conversionJob.findFirst({
    where: { status: "QUEUED" },
    orderBy: { createdAt: "asc" },
    include: { product: { select: { id: true, slug: true } } },
  });

  if (!job) return false;

  // Claim job sequentially
  await prisma.conversionJob.update({
    where: { id: job.id },
    data: { status: "PROCESSING", startedAt: new Date() },
  });

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "ctge-conv-"));
  try {
    const inputPath = path.join(tmpDir, `source.${job.sourceExt}`);
    const glbPath = path.join(tmpDir, "output.glb");
    const usdzPath = path.join(tmpDir, "output.usdz");

    console.log(`[Worker] Processing job ${job.id} (${job.sourceKey})...`);
    await downloadSourceToFile(job.sourceKey, inputPath);

    const diagnostics = await runBlender({
      inputPath,
      glbPath,
      usdzPath,
      autoGround: job.autoGround,
    });

    const slug = sanitizeSlug(job.product.slug);
    const shortHash = crypto.randomBytes(4).toString("hex");

    const glbBuf = await fs.readFile(glbPath);
    const glbKey = `models/${slug}/desktop-${shortHash}.glb`;
    const glbUrl = await uploadBuffer({
      storageKey: glbKey,
      buffer: glbBuf,
      contentType: "model/gltf-binary",
    });

    let usdzUrl: string | null = null;
    let usdzKey: string | null = null;
    let usdzSize = 0;

    if (diagnostics.usdzExported) {
      try {
        const usdzBuf = await fs.readFile(usdzPath);
        usdzKey = `models/${slug}/ios-${shortHash}.usdz`;
        usdzUrl = await uploadBuffer({
          storageKey: usdzKey,
          buffer: usdzBuf,
          contentType: "model/vnd.usdz+zip",
        });
        usdzSize = usdzBuf.byteLength;
      } catch {
        usdzUrl = null;
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.mediaAsset.upsert({
        where: { storageKey: glbKey },
        update: { publicUrl: glbUrl, sizeBytes: BigInt(glbBuf.byteLength), status: "ACTIVE" },
        create: {
          storageKey: glbKey,
          publicUrl: glbUrl,
          kind: "GLB_DESKTOP",
          mimeType: "model/gltf-binary",
          sizeBytes: BigInt(glbBuf.byteLength),
          status: "ACTIVE",
        },
      });

      if (usdzKey && usdzUrl) {
        await tx.mediaAsset.upsert({
          where: { storageKey: usdzKey },
          update: { publicUrl: usdzUrl, sizeBytes: BigInt(usdzSize), status: "ACTIVE" },
          create: {
            storageKey: usdzKey,
            publicUrl: usdzUrl,
            kind: "USDZ",
            mimeType: "model/vnd.usdz+zip",
            sizeBytes: BigInt(usdzSize),
            status: "ACTIVE",
          },
        });
      }

      // Never auto-publish converted models: save as DRAFT for manual admin inspection
      await tx.product.update({
        where: { id: job.productId },
        data: {
          glbUrl,
          usdzUrl: usdzUrl ?? undefined,
          glbMeta: {
            triangles: diagnostics.triangles,
            dimensions: diagnostics.dimensions,
            format: usdzUrl
              ? "GLB (Android/Web) + USDZ (iOS)"
              : "GLB (Android/Web)",
            convertedFrom: job.sourceExt,
          },
          status: "DRAFT",
        },
      });

      await tx.conversionJob.update({
        where: { id: job.id },
        data: {
          status: "DONE",
          outputGlbUrl: glbUrl,
          outputUsdzUrl: usdzUrl,
          diagnosticsJson: diagnostics as unknown as Prisma.InputJsonValue,
          finishedAt: new Date(),
        },
      });
    });

    console.log(`[Worker] Job ${job.id} completed -> ${glbUrl}`);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message.slice(0, 1500) : "Unknown worker error";
    console.error(`[Worker] Job ${job.id} failed:`, msg);
    await prisma.conversionJob.update({
      where: { id: job.id },
      data: {
        status: "FAILED",
        errorLog: msg,
        finishedAt: new Date(),
      },
    });
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }

  return true;
}

async function main() {
  console.log(
    `[Worker] CANTHO GREEN EXPO 2027 3D Auto-Convert Worker started (poll=${POLL_INTERVAL_MS}ms, driver=${getActiveStorageDriver()})`
  );
  await recoverStuckJobs();

  // Sequential infinite poll loop (1 job at a time to protect VPS RAM)
  while (true) {
    try {
      await recoverStuckJobs();
      const processed = await processNextJob();
      if (!processed) {
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      }
    } catch (err) {
      console.error("[Worker] Poll loop error:", err);
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS * 2));
    }
  }
}

main().catch((err) => {
  console.error("[Worker] Fatal error:", err);
  process.exit(1);
});
