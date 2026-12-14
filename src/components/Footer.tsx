import Link from "next/link";
import { Calendar, Clock, MapPin, Compass, Box } from "lucide-react";
import { SITE_CONFIG } from "@/data/site";
import { QrCodeCard } from "./QrCodeCard";

export function Footer() {
  return (
    <footer
      className="mt-auto text-[#E6EFE1]"
      style={{ background: "var(--blk)" }}
    >
      <div className="gv-wrap py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Column 1: Brand */}
          <div className="flex flex-col gap-3">
            <div
              className="inline-flex w-fit items-center gap-2.5 rounded-[12px] px-3 py-1.5"
              style={{ background: "#F7F4EA", color: "#105000" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo_ct.webp"
                alt="CANTHO GREEN EXPO 2027 Logo"
                className="h-9 w-auto object-contain"
              />
              <span className="font-cond text-base font-extrabold tracking-wide text-[#002A15]">
                CANTHO GREEN EXPO 2027
              </span>
            </div>
            <p className="font-cond text-xs font-bold uppercase tracking-widest text-[#C6EA8F]">
              TRIỂN LÃM SỐ 3D · AR · TOUR 360° CẦN THƠ
            </p>
            <p className="text-sm leading-relaxed text-[#D9E2DB]">
              Không gian trải nghiệm số kết nối di sản sông nước, thủ công mỹ nghệ
              và nông sản xanh của Thành phố Cần Thơ tới khách tham quan toàn cầu.
            </p>
            <p className="font-mono-code text-xs text-[#FFCF82]">
              {SITE_CONFIG.hashtag}
            </p>
          </div>

          {/* Column 2: Visit Info */}
          <div>
            <h4
              className="mb-3.5 text-sm font-extrabold uppercase tracking-wider"
              style={{ color: "var(--cta)" }}
            >
              Thông tin tham quan
            </h4>
            <ul className="space-y-2.5 text-sm text-[#D9E2DB]">
              <li className="flex items-start gap-2.5">
                <Calendar className="h-4 w-4 mt-0.5 shrink-0 text-[#FFCF82]" />
                <span>{SITE_CONFIG.eventDates}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#FFCF82]" />
                <span>{SITE_CONFIG.venue}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 mt-0.5 shrink-0 text-[#FFCF82]" />
                <span>{SITE_CONFIG.hours}</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Explore */}
          <div>
            <h4
              className="mb-3.5 text-sm font-extrabold uppercase tracking-wider"
              style={{ color: "var(--cta)" }}
            >
              Khám phá nhanh
            </h4>
            <ul className="space-y-2 text-sm text-[#D9E2DB]">
              <li>
                <Link href="/#home" className="hover:text-[#FFCF82] transition-colors">
                  Trang chủ CANTHO GREEN EXPO
                </Link>
              </li>
              <li>
                <Link
                  href="/#tour-360"
                  className="inline-flex items-center gap-1.5 hover:text-[#FFCF82] transition-colors"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Trải nghiệm Cần Thơ qua Tour 360°</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/#san-pham-3d"
                  className="inline-flex items-center gap-1.5 hover:text-[#FFCF82] transition-colors"
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>Sản phẩm trưng bày 3D &amp; AR</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Connect QR */}
          <div>
            <h4
              className="mb-3.5 text-sm font-extrabold uppercase tracking-wider"
              style={{ color: "var(--cta)" }}
            >
              Mở nhanh trên di động
            </h4>
            <div className="w-fit">
              <QrCodeCard compact label="Quét QR xem AR" />
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-white/15 pt-5 text-xs text-[#C8D8CE]">
          <span>{SITE_CONFIG.organizer}</span>
          <span>© 2027 CANTHO GREEN EXPO. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
