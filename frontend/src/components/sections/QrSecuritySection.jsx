import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, KeyRound, ServerCog, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/common/Reveal";
import { useSite } from "@/i18n/useSite";

const QR_SIZE = 29;

const SECURITY_STYLES = [
  {
    icon: KeyRound,
    badge: true,
    cardBorder: "border-[#F58220]/70 hover:border-[#F58220]",
    iconBox: "bg-gradient-to-br from-[#FDB022] to-[#F58220] ring-4 ring-orange-100/80",
  },
  {
    icon: ServerCog,
    cardBorder: "border-[#082B70]/70 hover:border-[#082B70]",
    iconBox: "bg-gradient-to-br from-[#1d4ed8] to-[#082B70] ring-4 ring-blue-100/80",
  },
  {
    icon: ShieldCheck,
    cardBorder: "border-[#16A34A]/70 hover:border-[#16A34A]",
    iconBox: "bg-gradient-to-br from-[#22c55e] to-[#15803d] ring-4 ring-emerald-100/80",
  },
];

function isFinderCell(row, col) {
  const topLeft = row <= 7 && col <= 7;
  const topRight = row <= 7 && col >= QR_SIZE - 8;
  const bottomLeft = row >= QR_SIZE - 8 && col <= 7;

  if (!topLeft && !topRight && !bottomLeft) {
    return null;
  }

  const localR = row >= QR_SIZE - 8 ? row - (QR_SIZE - 7) : row;
  const localC = col >= QR_SIZE - 8 ? col - (QR_SIZE - 7) : col;

  // 1-cell white separator around each 7x7 finder box
  if (localR < 0 || localR > 6 || localC < 0 || localC > 6) {
    return false;
  }

  const onOuterBorder = localR === 0 || localR === 6 || localC === 0 || localC === 6;
  const inInnerSquare = localR >= 2 && localR <= 4 && localC >= 2 && localC <= 4;
  return onOuterBorder || inInnerSquare;
}

function isAlignmentCell(row, col) {
  // Standard Version-3 alignment square near bottom-right (rows 20..24, cols 20..24)
  if (row < 20 || row > 24 || col < 20 || col > 24) {
    return null;
  }
  const onEdge = row === 20 || row === 24 || col === 20 || col === 24;
  const isCenter = row === 22 && col === 22;
  return onEdge || isCenter;
}

function buildQrModules() {
  const cells = [];

  for (let row = 0; row < QR_SIZE; row += 1) {
    for (let col = 0; col < QR_SIZE; col += 1) {
      // Reserve quiet center box for the MaanakSetu emblem
      const inCenterLogoZone = row >= 11 && row <= 17 && col >= 10 && col <= 18;
      if (inCenterLogoZone) {
        continue;
      }

      const finder = isFinderCell(row, col);
      if (finder !== null) {
        if (finder) cells.push({ row, col });
        continue;
      }

      const alignment = isAlignmentCell(row, col);
      if (alignment !== null) {
        if (alignment) cells.push({ row, col });
        continue;
      }

      // Alternating timing lines on row 6 and col 6
      if (row === 6 || col === 6) {
        if ((row + col) % 2 === 0) cells.push({ row, col });
        continue;
      }

      // Deterministic pseudo-random data bits
      const hash = (row * 31 + col * 17 + row * col * 7) % 11;
      if (hash < 5) {
        cells.push({ row, col });
      }
    }
  }

  return cells;
}

const QR_MODULES = buildQrModules();

function QrCertificateCard({ qr }) {
  return (
    <div className="mx-auto w-full max-w-[390px] rounded-[28px] bg-[linear-gradient(90deg,#F58220_0%,#d4dce8_28%,#d4dce8_72%,#138A3D_100%)] p-[2px] shadow-[0_22px_50px_-14px_rgba(8,43,112,0.18)]">
      <div className="rounded-[26px] bg-white px-5 py-6 sm:px-7">
        {/* Top live status pill */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-[#ebfaef] px-4 py-1.5 text-xs font-medium text-[#15803d] shadow-2xs sm:text-[13px]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#16a34a] shadow-[0_0_8px_#22c55e]" />
            <span>
              <strong className="font-bold tracking-wide">{qr.verifiedPill}</strong> &bull;{" "}
              {qr.validTill}
            </span>
          </div>
        </div>

        {/* Vector QR code with center MaanakSetu emblem and animated green scan line */}
        <div className="relative mx-auto mt-5 w-full max-w-[270px] rounded-2xl bg-white p-2">
          <svg
            viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Sample MaanakSetu verification QR code for certificate MS-2026-000123"
          >
            <rect width={QR_SIZE} height={QR_SIZE} fill="#ffffff" />
            {QR_MODULES.map(({ row, col }) => (
              <rect
                key={`${row}-${col}`}
                x={col}
                y={row}
                width={1.02}
                height={1.02}
                fill="#0b1120"
              />
            ))}
          </svg>

          {/* Center MaanakSetu emblem inside reserved white space */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 flex h-[28%] w-[31%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-white px-2 py-1 shadow-[0_2px_10px_rgba(8,43,112,0.1)]">
            <img
              src="/images/maanaksetu-logo.webp"
              alt="MaanakSetu"
              className="max-h-full w-auto object-contain"
              loading="lazy"
            />
          </div>

          {/* Animated glowing green laser scanner beam */}
          <div
            aria-hidden
            className="qr-scan-beam pointer-events-none absolute inset-x-[-8%] z-10 -translate-y-1/2"
          >
            <div className="mx-auto h-9 w-full bg-[radial-gradient(ellipse_at_center,rgba(34,197,94,0.45)_0%,rgba(74,222,128,0.18)_48%,transparent_75%)] blur-[2px]" />
            <div className="absolute left-0 right-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[linear-gradient(90deg,transparent_0%,rgba(74,222,128,0.9)_18%,#dcfce7_50%,rgba(74,222,128,0.9)_82%,transparent_100%)] shadow-[0_0_16px_3px_rgba(34,197,94,0.75)]" />
          </div>
        </div>

        {/* Dark navy certificate ID banner */}
        <div className="mt-5 rounded-2xl bg-gradient-to-r from-[#0a2351] via-[#13326b] to-[#0a2351] px-4 py-3 text-center text-white shadow-md">
          <p className="text-[11px] font-semibold tracking-wider text-blue-200/90 uppercase">
            {qr.certIdLabel}
          </p>
          <p className="mt-0.5 text-sm font-bold tracking-wide sm:text-[15px]">
            MS-2026-000123 &bull; {qr.scanToVerify}
          </p>
        </div>
      </div>
    </div>
  );
}

export function QrSecuritySection() {
  const { t } = useSite();
  const navigate = useNavigate();

  function handleTrySampleScan() {
    const verifySection = document.getElementById("verify");
    if (verifySection) {
      window.dispatchEvent(
        new CustomEvent("maanaksetu:sample-verify", { detail: "MS-2026-000123" }),
      );
      verifySection.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    navigate({ to: "/info/$page", params: { page: "verify" } });
  }

  return (
    <section id="qr-security" className="scroll-mt-24 bg-surface py-14 sm:py-16">
      <Reveal className="mx-auto grid w-full items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 lg:px-10">
        {/* Left: Animated Verified QR Card */}
        <QrCertificateCard qr={t.qr} />

        {/* Right: Heading, 3 Highlighted Security Cards, and Sample Scan CTA */}
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F58220]">
            {t.qr.eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#082B70] sm:text-[2rem]">
            {t.qrTitle}
          </h2>
          <span aria-hidden className="mt-3 block h-1 w-14 rounded-full bg-[#F58220]" />

          <ul className="mt-6 space-y-4">
            {SECURITY_STYLES.map(({ icon: Icon, badge, cardBorder, iconBox }, i) => {
              const point = t.qr.points[i];
              return (
                <li
                  key={i}
                  className={`relative flex items-center gap-4 rounded-2xl border bg-white px-4 py-4 shadow-[0_6px_18px_rgba(8,43,112,0.05)] transition sm:px-5 ${cardBorder}`}
                >
                  {badge && (
                    <span className="absolute right-3.5 top-3 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold tracking-wider text-slate-500">
                      {t.qr.newBadge}
                    </span>
                  )}

                  <span
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white shadow-sm ${iconBox}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>

                  <div className="min-w-0 pr-6">
                    <h3 className="text-sm font-bold text-[#082B70] sm:text-base">{point.title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {point.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleTrySampleScan}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#0a2351] to-[#1e3a8a] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_22px_rgba(8,43,112,0.22)] transition hover:brightness-110"
            >
              <span>{t.qr.trySampleBtn}</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
            <span className="text-xs font-medium text-slate-500 sm:text-sm">
              {t.qr.handHeldNote}
            </span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
