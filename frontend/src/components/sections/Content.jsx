import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  Bell,
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  ClipboardCheck,
  CloudUpload,
  Download,
  FileBadge2,
  FileText,
  FileUp,
  FlaskConical,
  Info,
  ListChecks,
  QrCode,
  RefreshCcw,
  Scale,
  SearchCheck,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserPlus,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Reveal, SectionHeading } from "@/components/common/Reveal";
import { FaqSection } from "@/components/sections/FaqSection";
import { QrSecuritySection } from "@/components/sections/QrSecuritySection";
import { downloads, stats } from "@/data/mock";
import { useSite } from "@/i18n/useSite";
import { fetchPublicNotices } from "@/services/notices";

export function About() {
  const { t } = useSite();
  return (
    <section id="about" className="bg-surface py-16">
      <Reveal className="mx-auto grid w-full items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-10">
        <div>
          <SectionHeading eyebrow={t.about.eyebrow} title={t.aboutTitle} center={false} />
          <p className="text-foreground">
            {t.about.p1Before} <strong>{t.about.p1Bold1}</strong> {t.about.p1Mid}{" "}
            <strong>{t.about.p1Bold2}</strong>
            {t.about.p1After}
          </p>
          <p className="mt-4 text-foreground">{t.about.p2}</p>
          <div className="mt-6 flex gap-3 rounded-lg border-l-4 border-saffron bg-accent p-4 text-sm text-accent-foreground">
            <Info className="h-5 w-5 shrink-0" aria-hidden />
            <p>{t.about.note}</p>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md rounded-2xl border border-blue-100/90 bg-white p-10 shadow-card">
          <img
            src="/images/maanaksetu-logo.webp"
            alt="MaanakSetu logo"
            className="mx-auto w-full max-w-xs"
            width={420}
            height={336}
            loading="lazy"
            decoding="async"
          />
          <p className="mt-6 text-center text-lg font-semibold text-navy">{t.about.bridgeLine}</p>
        </div>
      </Reveal>
    </section>
  );
}

function ServicesWatermark() {
  return (
    <svg
      viewBox="0 0 260 110"
      className="pointer-events-none absolute right-14 top-2 hidden h-24 w-60 select-none text-[#82a3db] opacity-25 md:block"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {/* Traditional balance */}
      <path d="M55 16v64M37 80h36M28 28h54" />
      <path d="M28 28l-11 26h22l-11-26zM82 28l-11 26h22l-11-26z" />
      <path d="M17 54a11 11 0 0 0 22 0M71 54a11 11 0 0 0 22 0" />
      {/* Digital platform weighing scale */}
      <rect x="136" y="18" width="76" height="14" rx="3" />
      <path d="M144 32l-14 16h88l-14-16" />
      <rect x="128" y="48" width="92" height="32" rx="5" />
      <rect x="148" y="56" width="38" height="14" rx="2" />
      <circle cx="201" cy="63" r="3" />
    </svg>
  );
}

function PillHeading({ eyebrow, title, sub }) {
  return (
    <div className="relative z-10 mx-auto mb-8 max-w-2xl text-center">
      <div className="mb-2 flex items-center justify-center gap-3">
        <span className="h-[1.5px] w-10 rounded-full bg-[#F58220]/70" aria-hidden />
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F58220] sm:text-xs">
          {eyebrow}
        </p>
        <span className="h-[1.5px] w-10 rounded-full bg-[#F58220]/70" aria-hidden />
      </div>
      <h2 className="text-2xl font-extrabold tracking-tight text-[#082B70] sm:text-3xl">{title}</h2>
      {sub && <p className="mt-2 text-xs text-slate-600 sm:text-sm">{sub}</p>}
    </div>
  );
}

const stepIcons = [UserPlus, Scale, FileUp, ClipboardCheck, QrCode, RefreshCcw];

export function HowItWorks() {
  const { t } = useSite();
  return (
    <section id="how" className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-10">
      <Reveal className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] px-5 py-10 shadow-[0_8px_28px_rgba(8,43,112,0.05)] sm:px-8 lg:px-10">
        <PillHeading eyebrow={t.how.eyebrow} title={t.howTitle} sub={t.how.sub} />
        <ol className="relative z-10 grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {t.how.steps.map(({ title, text }, i) => {
            const I = stepIcons[i];
            return (
              <li key={i} className="relative flex flex-col items-center text-center">
                <div className="relative">
                  <span className="grid h-16 w-16 place-items-center rounded-full border border-blue-200/80 bg-[#e6effd] text-[#082B70] shadow-2xs">
                    <I className="h-7 w-7" aria-hidden />
                  </span>
                  <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-[#F58220] text-xs font-bold text-white shadow-xs">
                    {i + 1}
                  </span>
                </div>
                {i < t.how.steps.length - 1 && (
                  <ArrowRight
                    aria-hidden
                    className="pointer-events-none absolute -right-5 top-6 hidden h-4 w-4 text-[#2563EB]/75 lg:block"
                  />
                )}
                <h3 className="mt-3 text-sm font-bold text-[#082B70]">{title}</h3>
                <p className="mt-1 max-w-[19ch] text-xs leading-snug text-slate-600">{text}</p>
              </li>
            );
          })}
        </ol>
      </Reveal>
    </section>
  );
}

const serviceMeta = [
  {
    icon: Building2,
    stripe: "bg-[#F58220]",
    iconBox: "bg-[#e7f2ff] text-[#0284C7]",
    to: "/register",
  },
  {
    icon: Scale,
    stripe: "bg-[#138A3D]",
    iconBox: "bg-[#eaf9ef] text-[#138A3D]",
    to: "/login",
  },
  {
    icon: SearchCheck,
    stripe: "bg-[#7C3AED]",
    iconBox: "bg-[#eef2ff] text-[#1D4ED8]",
    to: "/login",
  },
  {
    icon: CloudUpload,
    stripe: "bg-[#F59E0B]",
    iconBox: "bg-[#fff4e5] text-[#F58220]",
    to: "/login",
  },
  {
    icon: ListChecks,
    stripe: "bg-[#7C3AED]",
    iconBox: "bg-[#f3ebff] text-[#7C3AED]",
    to: "/login",
  },
  {
    icon: CalendarClock,
    stripe: "bg-[#0EA5E9]",
    iconBox: "bg-[#e7f3ff] text-[#0284C7]",
    to: "/login",
  },
  {
    icon: FileBadge2,
    stripe: "bg-[#138A3D]",
    iconBox: "bg-[#eaf9ef] text-[#138A3D]",
    to: "/info/$page",
    params: { page: "verify" },
  },
  {
    icon: Bell,
    stripe: "bg-[#7C3AED]",
    iconBox: "bg-[#f3ebff] text-[#7C3AED]",
    to: "/login",
  },
];

export function Services() {
  const { t } = useSite();
  return (
    <section id="services" className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-10">
      <Reveal className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] px-5 py-10 shadow-[0_8px_28px_rgba(8,43,112,0.05)] sm:px-8 lg:px-10">
        <ServicesWatermark />
        <PillHeading eyebrow={t.services.eyebrow} title={t.servicesTitle} sub={t.services.sub} />
        <div className="relative z-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {serviceMeta.map(({ icon: I, stripe, iconBox, to, params }, idx) => {
            const { title, text } = t.services.items[idx];
            return (
              <Link
                key={idx}
                to={to}
                params={params}
                className="group relative flex items-center gap-3.5 overflow-hidden rounded-2xl border border-slate-100 bg-white px-4 py-4 shadow-[0_6px_18px_rgba(8,43,112,0.05)] transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_12px_26px_rgba(8,43,112,0.1)]"
              >
                <span
                  className={`absolute inset-y-2.5 left-0 w-1 rounded-r-full ${stripe}`}
                  aria-hidden
                />
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${iconBox}`}
                >
                  <I className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold leading-snug text-[#082B70]">{title}</h3>
                  <p className="mt-0.5 text-xs leading-snug text-slate-600">{text}</p>
                </div>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#082B70]"
                  aria-hidden
                />
              </Link>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}

const rolesMeta = [
  { icon: Building2, iconColor: "text-[#F59E0B]", borderBottom: "border-b-[#F58220]" },
  { icon: ShieldCheck, iconColor: "text-[#FBBF24]", borderBottom: "border-b-[#0284C7]" },
  { icon: FlaskConical, iconColor: "text-[#4ADE80]", borderBottom: "border-b-[#138A3D]" },
  { icon: UserCog, iconColor: "text-[#F59E0B]", borderBottom: "border-b-[#7C3AED]" },
];

export function WhoUses() {
  const { t } = useSite();
  return (
    <section className="mx-auto w-full px-4 py-6 sm:px-6 lg:px-10">
      <Reveal className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] px-5 py-10 shadow-[0_8px_28px_rgba(8,43,112,0.05)] sm:px-8 lg:px-10">
        <PillHeading eyebrow={t.who.eyebrow} title={t.whoTitle} />
        <div className="relative z-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {rolesMeta.map(({ icon: I, iconColor, borderBottom }, idx) => {
            const { title, points } = t.who.roles[idx];
            return (
              <article
                key={idx}
                className={`overflow-hidden rounded-2xl border border-slate-100 border-b-[4px] ${borderBottom} bg-white shadow-[0_8px_22px_rgba(8,43,112,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(8,43,112,0.1)]`}
              >
                <div className="flex items-center gap-2.5 bg-gradient-to-r from-[#061B59] to-[#082B70] px-4 py-3 text-white">
                  <I className={`h-5 w-5 shrink-0 ${iconColor}`} aria-hidden />
                  <h3 className="text-sm font-bold sm:text-[15px]">{title}</h3>
                </div>
                <ul className="space-y-2.5 px-4 py-4 text-xs font-medium text-slate-700 sm:text-[13px]">
                  {points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#138A3D]" aria-hidden />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}

function Counter({ value }) {
  const [n, setN] = useState(value);
  const ref = useRef(null);
  const animated = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || animated.current) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting || animated.current) return;
      animated.current = true;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 900);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return <span ref={ref}>{n.toLocaleString("en-IN")}</span>;
}

const statStyles = [
  {
    icon: ClipboardCheck,
    iconBox: "bg-[#eaf2ff] text-[#082B70]",
    borderBottom: "border-b-[#082B70]",
  },
  { icon: Scale, iconBox: "bg-[#eaf9ef] text-[#138A3D]", borderBottom: "border-b-[#138A3D]" },
  { icon: Award, iconBox: "bg-[#fff4e5] text-[#F58220]", borderBottom: "border-b-[#F58220]" },
  { icon: UserCheck, iconBox: "bg-[#f3ebff] text-[#7C3AED]", borderBottom: "border-b-[#7C3AED]" },
];

export function Stats() {
  const { t } = useSite();
  return (
    <section className="relative overflow-hidden bg-[linear-gradient(180deg,#ffffff_0%,#ffffff_55%,#edf5ff_100%)] pt-12">
      <div className="mx-auto w-full px-4 sm:px-6 lg:px-10">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#082B70] sm:text-3xl">
            {t.statsTitle}
          </h2>
          <span aria-hidden className="mx-auto mt-2.5 block h-1 w-10 rounded-full bg-[#F58220]" />
          <p className="mt-2.5 text-xs text-slate-600 sm:text-sm">{t.stats.sub}</p>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => {
            const { icon: Icon, iconBox, borderBottom } = statStyles[i] ?? statStyles[0];
            return (
              <div
                key={s.label}
                className={`flex items-center gap-3.5 rounded-2xl border border-slate-100 border-b-[4px] ${borderBottom} bg-white px-5 py-4 shadow-[0_8px_22px_rgba(8,43,112,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(8,43,112,0.1)]`}
              >
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${iconBox}`}
                >
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                <span className="h-10 w-px shrink-0 bg-slate-200" aria-hidden />
                <div className="min-w-0">
                  <dd className="text-2xl font-extrabold leading-none tracking-tight text-[#F58220] sm:text-[1.7rem]">
                    <Counter value={s.value} />+
                  </dd>
                  <dt className="mt-1.5 text-xs font-medium text-slate-600 sm:text-[13px]">
                    {t.stats.labels[i] ?? s.label}
                  </dt>
                </div>
              </div>
            );
          })}
        </dl>
      </div>

      <div className="mt-6 w-full select-none sm:mt-8">
        <img
          src="/images/stats-skyline.webp"
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          width={1440}
          height={340}
          className="block h-auto w-full object-bottom"
        />
      </div>
    </section>
  );
}

function formatNoticeBadgeDate(iso) {
  if (!iso) return { day: "--", month: "---" };
  try {
    const d = new Date(iso);
    const day = d.toLocaleDateString("en-IN", { day: "2-digit" });
    const month = d.toLocaleDateString("en-IN", { month: "short" });
    return { day, month };
  } catch {
    return { day: "--", month: "---" };
  }
}

export function NoticesDownloads() {
  const { t } = useSite();
  const noticesQuery = useQuery({
    queryKey: ["public-notices", "home"],
    queryFn: () => fetchPublicNotices({ page: 1, limit: 5 }),
    staleTime: 60 * 1000,
    retry: 1,
  });
  const liveNotices = noticesQuery.data?.items || [];

  return (
    <section id="notices" className="py-12">
      <Reveal className="mx-auto grid w-full gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:px-10">
        {/* Left Card: Latest Published Notices */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_24px_rgba(8,43,112,0.06)]">
          <div className="h-1 w-full bg-[#F58220]" aria-hidden />
          <div className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#082B70] sm:text-xl">
                <Bell className="h-5 w-5 text-[#F58220]" aria-hidden />
                {t.noticesTitle}
              </h2>
              <Link
                to="/info/$page"
                params={{ page: "notices" }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F58220] hover:underline"
              >
                <span>{t.noticesSection.viewAllNotices}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            {noticesQuery.isLoading ? (
              <div className="space-y-3 py-2" aria-busy="true">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : noticesQuery.isError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-xs text-rose-800">
                <p>Unable to load published notices right now.</p>
                <button
                  type="button"
                  onClick={() => noticesQuery.refetch()}
                  className="mt-2 font-semibold text-[#082B70] hover:underline"
                >
                  Retry
                </button>
              </div>
            ) : liveNotices.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
                No official notices have been published yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {liveNotices.map((n) => {
                  const { day, month } = formatNoticeBadgeDate(n.publishedAt || n.createdAt);
                  const publishedTime = n.publishedAt ? new Date(n.publishedAt).getTime() : 0;
                  const isNew =
                    publishedTime > 0 && Date.now() - publishedTime <= 14 * 24 * 60 * 60 * 1000;
                  return (
                    <li key={n.id}>
                      <Link
                        to="/info/$page"
                        params={{ page: "notices" }}
                        className="group flex items-center gap-3.5 py-3 transition-colors hover:bg-[#EEF5FF]/40"
                      >
                        <span
                          className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-center leading-none ${
                            isNew
                              ? "bg-[#082B70] text-white"
                              : "border border-blue-200 bg-[#f0f6ff] text-[#082B70]"
                          }`}
                        >
                          <span>
                            <span className="block text-base font-bold">{day}</span>
                            <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide opacity-80">
                              {month}
                            </span>
                          </span>
                        </span>

                        <span className="min-w-0 flex-1 text-xs font-medium leading-snug text-slate-800 group-hover:text-[#082B70] sm:text-sm">
                          {isNew && (
                            <span className="mr-2 inline-block rounded bg-[#F58220] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                              {t.noticesSection.newBadge}
                            </span>
                          )}
                          {n.title}
                        </span>

                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#082B70]"
                          aria-hidden
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right Card: Downloads */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_24px_rgba(8,43,112,0.06)]">
          <div className="h-1 w-full bg-[#138A3D]" aria-hidden />
          <div className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#082B70] sm:text-xl">
                <Download className="h-5 w-5 text-[#138A3D]" aria-hidden />
                {t.downloadsTitle}
              </h2>
              <Link
                to="/info/$page"
                params={{ page: "notices" }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#138A3D] hover:underline"
              >
                <span>{t.noticesSection.viewAllResources}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            <ul className="divide-y divide-slate-100">
              {downloads.map((d, idx) => {
                const title = t.noticesSection.downloads[idx] ?? d.title;
                return (
                  <li key={d.title} className="flex items-center gap-3.5 py-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-[#D92D20]">
                      <FileText className="h-5 w-5" aria-hidden />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold text-slate-800 sm:text-sm">{title}</p>
                        {d.tag && (
                          <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-slate-600">
                            {d.tag}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span>PDF · {d.size}</span>
                        {d.isNew && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                            {t.noticesSection.newBadge}
                          </span>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-label={`${t.noticesSection.downloadBtn} ${title}`}
                      onClick={() =>
                        toast.info(
                          `Resource "${title}" (${d.size}) will download once file storage is connected.`,
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#138A3D] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#138A3D] transition hover:bg-emerald-50"
                    >
                      <span>{t.noticesSection.downloadBtn}</span>
                      <Download className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function QrSecurity() {
  return <QrSecuritySection />;
}

export function Faq() {
  return <FaqSection />;
}
