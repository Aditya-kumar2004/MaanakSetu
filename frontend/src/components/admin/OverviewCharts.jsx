import { useState } from "react";

const STATUS_COLORS = {
  OPEN: "#1E9E4A",
  IN_REVIEW: "#2563EB",
  RESOLVED: "#F28C28",
  CLOSED: "#7C3AED",
};

export function RegistrationsLineChart({ data = [], title }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const width = 520;
  const height = 210;
  const pad = { top: 18, right: 16, bottom: 30, left: 36 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxCount = Math.max(5, ...data.map((d) => d.count || 0));
  const niceMax = Math.ceil(maxCount / 5) * 5;

  const points = data.map((d, i) => {
    const x = pad.left + (data.length <= 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const y = pad.top + plotH - ((d.count || 0) / niceMax) * plotH;
    return { ...d, x, y };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${pad.top + plotH} L ${points[0].x} ${pad.top + plotH} Z`
      : "";

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#1F2A6B] sm:text-base">{title}</h2>
        {hoverIdx !== null && points[hoverIdx] && (
          <span className="rounded-md bg-[#EEF5FF] px-2 py-0.5 text-xs font-semibold text-[#1F2A6B]">
            {points[hoverIdx].monthKey}: {points[hoverIdx].count}
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-48 w-full min-w-[340px]"
          role="img"
          aria-label={title}
        >
          <defs>
            <linearGradient id="regAreaGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => {
            const y = pad.top + plotH - (tick / niceMax) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={y}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                />
                <text x={pad.left - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#64748B">
                  {tick}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#regAreaGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#1F4BB8"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {points.map((p, i) => (
            <g
              key={p.monthKey}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={hoverIdx === i ? 5 : 3.5}
                fill="#FFFFFF"
                stroke="#1F4BB8"
                strokeWidth="2.2"
              />
              <text x={p.x} y={height - 8} textAnchor="middle" fontSize="10" fill="#475569">
                {p.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

export function GrievanceDonutChart({ counts = {}, total = 0, title, totalLabel, statusLabels }) {
  const keys = ["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"];
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = keys.map((key) => {
    const val = counts[key] || 0;
    const pct = total > 0 ? val / total : 0;
    const dash = pct * circumference;
    const seg = {
      key,
      val,
      pct: total > 0 ? ((val / total) * 100).toFixed(1) : "0.0",
      dashArray: `${dash} ${circumference - dash}`,
      dashOffset: -offset,
      color: STATUS_COLORS[key],
      label: statusLabels?.[key] ?? key,
    };
    offset += dash;
    return seg;
  });

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <h2 className="mb-4 text-sm font-bold text-[#1F2A6B] sm:text-base">{title}</h2>

      <div className="flex flex-wrap items-center justify-center gap-5 sm:flex-nowrap sm:justify-between">
        <div className="relative h-36 w-36 shrink-0">
          <svg
            viewBox="0 0 140 140"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={title}
          >
            <circle cx="70" cy="70" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="18" />
            {total > 0 &&
              segments.map(
                (seg) =>
                  seg.val > 0 && (
                    <circle
                      key={seg.key}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="18"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                    />
                  ),
              )}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold text-[#1F2A6B]">{total}</span>
            <span className="text-[11px] font-medium text-slate-500">{totalLabel}</span>
          </div>
        </div>

        <ul className="w-full min-w-[190px] flex-1 space-y-2 text-xs sm:w-auto sm:min-w-0">
          {segments.map((seg) => (
            <li key={seg.key} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden
                />
                <span>{seg.label}</span>
              </span>
              <span className="tabular-nums text-slate-600">
                <strong className="text-slate-900">{seg.val}</strong> ({seg.pct}%)
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const BAR_COLORS = ["#1F4BB8", "#1E9E4A", "#F28C28", "#7C3AED", "#0284C7"];

export function CategoryBarsChart({ rows = [], title, emptyText }) {
  const total = rows.reduce((sum, r) => sum + (r.count || 0), 0);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <h2 className="mb-4 text-sm font-bold text-[#1F2A6B] sm:text-base">{title}</h2>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">{emptyText}</p>
      ) : (
        <ul className="space-y-3">
          {rows.slice(0, 6).map((r, idx) => {
            const pct = total > 0 ? Math.round(((r.count || 0) / total) * 100) : 0;
            const color = BAR_COLORS[idx % BAR_COLORS.length];
            return (
              <li key={r.category} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-slate-700">{r.category}</span>
                  <span className="shrink-0 font-bold text-[#1F2A6B]">
                    {r.count} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${Math.max(4, pct)}%`, backgroundColor: color }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
