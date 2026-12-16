import Link from "next/link";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Compass,
  Database,
  HardDrive,
  Plus,
  ArrowRight,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { getActiveStorageDriver } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  const storageDriver = getActiveStorageDriver();

  let dbConnected = false;
  let productTotal = 0;
  let productPublished = 0;
  let missingUsdzCount = 0;
  let tourTotal = 0;
  let recentProducts: {
    id: string;
    name: string;
    slug: string;
    status: string;
    updatedAt: Date;
  }[] = [];

  if (isDatabaseConfigured()) {
    try {
      const [pTotal, pPub, pNoUsdz, tTotal, recent] = await Promise.all([
        prisma.product.count(),
        prisma.product.count({ where: { status: "PUBLISHED" } }),
        prisma.product.count({
          where: { OR: [{ usdzUrl: null }, { usdzUrl: "" }] },
        }),
        prisma.tourScene.count(),
        prisma.product.findMany({
          take: 5,
          orderBy: { updatedAt: "desc" },
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
            updatedAt: true,
          },
        }),
      ]);
      dbConnected = true;
      productTotal = pTotal;
      productPublished = pPub;
      missingUsdzCount = pNoUsdz;
      tourTotal = tTotal;
      recentProducts = recent;
    } catch {
      dbConnected = false;
    }
  }

  return (
    <AdminShell adminEmail={session?.email}>
      <div className="space-y-6">
        {/* Top Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="gv-ey mb-2">BẢNG ĐIỀU KHIỂN QUẢN TRỊ</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Tổng quan CANTHO GREEN EXPO 2027
            </h1>
          </div>
          <Link href="/admin/products/new" className="gv-btn-pri text-sm">
            <Plus className="h-4 w-4" />
            <span>Thêm sản phẩm 3D mới</span>
          </Link>
        </div>

        {/* System Status Strip: PostgreSQL & Storage Driver */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            className="rounded-[18px] border p-4 flex items-start gap-3"
            style={{
              background: "var(--surface)",
              borderColor: dbConnected ? "var(--ok)" : "var(--warn)",
            }}
          >
            <Database
              className="h-5 w-5 mt-0.5 shrink-0"
              style={{ color: dbConnected ? "var(--ok)" : "var(--warn)" }}
            />
            <div className="text-sm">
              <div className="font-extrabold flex items-center gap-2">
                <span>PostgreSQL Database</span>
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    background: dbConnected
                      ? "var(--green-soft)"
                      : "rgba(166,101,13,0.12)",
                    color: dbConnected ? "var(--green-ink)" : "var(--warn)",
                  }}
                >
                  {dbConnected ? "Đã kết nối" : "Chưa kết nối"}
                </span>
              </div>
              {dbConnected ? (
                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  Đang đọc/ghi trực tiếp qua Prisma PostgreSQL. Trang công khai tự
                  động cập nhật sau mỗi lần lưu.
                </p>
              ) : (
                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  Hãy tạo file <code className="font-mono-code">.env</code> từ{" "}
                  <code className="font-mono-code">.env.example</code>, bật{" "}
                  <code className="font-mono-code">
                    Start-Service postgresql-x64-18
                  </code>{" "}
                  và chạy{" "}
                  <code className="font-mono-code">
                    npm run db:push; npm run db:seed
                  </code>
                  .
                </p>
              )}
            </div>
          </div>

          <div
            className="rounded-[18px] border p-4 flex items-start gap-3"
            style={{
              background: "var(--surface)",
              borderColor: "var(--line)",
            }}
          >
            <HardDrive
              className="h-5 w-5 mt-0.5 shrink-0"
              style={{ color: "var(--green)" }}
            />
            <div className="text-sm">
              <div className="font-extrabold flex items-center gap-2">
                <span>Storage Adapter</span>
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-bold uppercase font-mono-code"
                  style={{
                    background: "var(--green-soft)",
                    color: "var(--green-ink)",
                  }}
                >
                  {storageDriver === "r2" ? "Cloudflare R2" : "Local Disk"}
                </span>
              </div>
              <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                {storageDriver === "r2"
                  ? "Đang tải trực tiếp lên Cloudflare R2 qua Presigned URL ($0 phí băng thông)."
                  : "Đang dùng chế độ Local Disk (public/uploads/) cho môi trường dev. Điền R2_* trong .env để chuyển sang Cloudflare R2."}
              </p>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            className="rounded-[18px] border p-5"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              <span>Tổng Sản phẩm 3D</span>
              <Box className="h-4 w-4 text-[var(--green)]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold" style={{ color: "var(--green)" }}>
              {productTotal}
            </div>
            <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              {productPublished} đã xuất bản · {productTotal - productPublished} bản nháp
            </div>
          </div>

          <div
            className="rounded-[18px] border p-5"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              <span>Điểm chạm Tour 360°</span>
              <Compass className="h-4 w-4 text-[var(--green)]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold" style={{ color: "var(--green)" }}>
              {tourTotal}
            </div>
            <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              <Link href="/admin/tours" className="font-bold hover:underline" style={{ color: "var(--green)" }}>
                Quản lý Tour 360° (ZIP / URL) →
              </Link>
            </div>
          </div>

          <div
            className="rounded-[18px] border p-5"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              <span>Thiếu iOS AR (.usdz)</span>
              <AlertTriangle className="h-4 w-4 text-[var(--warn)]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold" style={{ color: "var(--warn)" }}>
              {missingUsdzCount}
            </div>
            <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              Sản phẩm chưa có file .usdz cho iPhone
            </div>
          </div>

          <div
            className="rounded-[18px] border p-5"
            style={{ background: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
              <span>Bảo mật Admin</span>
              <CheckCircle2 className="h-4 w-4 text-[var(--ok)]" />
            </div>
            <div className="mt-2 text-lg font-extrabold" style={{ color: "var(--ink)" }}>
              Proxy + JWT
            </div>
            <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              HttpOnly Cookie · Rate Limit đăng nhập
            </div>
          </div>
        </div>

        {/* Recent Products */}
        <div
          className="rounded-[20px] border p-5 space-y-4"
          style={{ background: "var(--surface)", borderColor: "var(--line)" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">
              Sản phẩm 3D cập nhật gần đây
            </h2>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
              style={{ color: "var(--green)" }}
            >
              <span>Quản lý tất cả</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentProducts.length === 0 ? (
            <p className="text-sm py-4" style={{ color: "var(--muted)" }}>
              Chưa có bản ghi nào trong PostgreSQL. Sau khi chạy{" "}
              <code className="font-mono-code">npm run db:push</code> và{" "}
              <code className="font-mono-code">npm run db:seed</code>, danh sách
              sản phẩm sẽ xuất hiện tại đây.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: "var(--line)" }}>
              {recentProducts.map((p) => (
                <div
                  key={p.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="text-sm font-bold hover:underline"
                    >
                      {p.name}
                    </Link>
                    <div
                      className="text-xs font-mono-code"
                      style={{ color: "var(--muted)" }}
                    >
                      /san-pham/{p.slug}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={
                        p.status === "PUBLISHED"
                          ? {
                              background: "var(--green-soft)",
                              color: "var(--green-ink)",
                            }
                          : {
                              background: "var(--surface-2)",
                              color: "var(--muted)",
                            }
                      }
                    >
                      {p.status === "PUBLISHED" ? "Đã đăng" : "Nháp"}
                    </span>
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="gv-btn-soft text-xs !py-1.5 !px-3"
                    >
                      Chỉnh sửa
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
