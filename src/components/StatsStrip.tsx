import { HOME_STATS } from "@/data/site";

export function StatsStrip() {
  return (
    <section className="gv-wrap -mt-6 relative z-20 mb-8">
      <div
        className="rounded-[22px] border p-5 md:p-6"
        style={{
          background: "var(--surface)",
          borderColor: "var(--line)",
          boxShadow: "var(--shadow)",
        }}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="gv-ey">Cần Thơ Xanh Bằng Số</span>
            <span className="text-sm font-bold" style={{ color: "var(--ink)" }}>
              Nền tảng trưng bày số
            </span>
          </div>
          <span
            className="font-cond text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--muted)" }}
          >
            DEMO CANTHO GREEN EXPO 2027
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {HOME_STATS.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3.5 rounded-[16px] border p-3.5"
              style={{
                background: "var(--surface-2)",
                borderColor: "var(--line)",
              }}
            >
              {/* Mini SVG visualization matching GreenVN .figstrip */}
              <div className="shrink-0 flex items-center justify-center w-12 h-12">
                {item.kind === "ring" && (
                  <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90">
                    <circle
                      cx="22"
                      cy="22"
                      r="17"
                      fill="none"
                      stroke="var(--line-2)"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="22"
                      cy="22"
                      r="17"
                      fill="none"
                      stroke="var(--green)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={`${(item.percent / 100) * 106.8} 106.8`}
                    />
                  </svg>
                )}

                {item.kind === "bar" && (
                  <div className="w-11 flex flex-col gap-1.5">
                    <div className="h-2.5 w-full rounded-full overflow-hidden bg-[var(--line-2)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.percent}%`,
                          background: "var(--green)",
                        }}
                      />
                    </div>
                    <div className="h-2 w-4/5 rounded-full overflow-hidden bg-[var(--line-2)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: "75%",
                          background: "var(--cta)",
                        }}
                      />
                    </div>
                  </div>
                )}

                {item.kind === "bars" && item.bars && (
                  <div className="flex items-end gap-1 h-9">
                    {item.bars.map((h, idx) => (
                      <span
                        key={idx}
                        className="w-1.5 rounded-t-full"
                        style={{
                          height: `${h}%`,
                          background:
                            idx % 2 === 0 ? "var(--green)" : "var(--cta)",
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div
                  className="text-[20px] font-extrabold leading-tight"
                  style={{ color: "var(--green)" }}
                >
                  {item.value}
                </div>
                <div
                  className="text-[13.5px] font-bold truncate"
                  style={{ color: "var(--ink)" }}
                >
                  {item.label}
                </div>
                <div
                  className="text-[11.5px] truncate"
                  style={{ color: "var(--muted)" }}
                >
                  {item.sub}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
