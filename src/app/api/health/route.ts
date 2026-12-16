import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { getActiveStorageDriver } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const storageDriver = getActiveStorageDriver();

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        db: "unconfigured",
        storage: storageDriver,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      db: "connected",
      storage: storageDriver,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        db: "disconnected",
        storage: storageDriver,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
