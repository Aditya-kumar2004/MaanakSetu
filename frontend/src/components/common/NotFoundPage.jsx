import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Headset,
  Home,
  LogIn,
  QrCode,
  Scale,
} from "lucide-react";
import { AuthFeatureStrip } from "@/components/layout/AuthFeatureStrip";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";

const LINK_ICONS = [QrCode, LogIn, Building2, Headset];

export function NotFoundPage() {
  const { t } = useSite();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const nf = t.notFoundPage;

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.history.back();
      return;
    }
    router.navigate({ to: "/" });
  }

  return (
    <section
      aria-label={nf.heading}
      className="relative flex min-h-[calc(100dvh-10rem)] flex-col justify-between overflow-x-hidden bg-[#EEF5FF] bg-[radial-gradient(circle_at_22%_30%,#ffffff_0%,#EEF5FF_58%,#dfecfd_100%)]"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="w-full overflow-hidden rounded-2xl border border-[#082B70]/12 bg-white shadow-[0_18px_48px_rgba(8,43,112,0.12)]">
          <div className="tricolor-bar h-1.5" aria-hidden />

          <div className="px-6 py-8 text-center sm:px-10 sm:py-10">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#F58220]/30 bg-orange-50/80 px-3.5 py-1 text-xs font-semibold text-[#b45309]">
              <Scale className="h-3.5 w-3.5 text-[#F58220]" aria-hidden />
              <span>{nf.badge}</span>
            </div>

            <div className="mt-5 flex flex-col items-center">
              <img
                src="/images/maanaksetu-logo.webp"
                alt="MaanakSetu logo"
                width={420}
                height={336}
                decoding="async"
                className="h-9 w-auto opacity-90 sm:h-11"
              />
              <p className="mt-2 font-mono text-6xl font-black tracking-tight text-[#082B70] sm:text-7xl">
                404
              </p>
              <span className="tricolor-bar mt-2 inline-block h-1 w-16 rounded-full" aria-hidden />
            </div>

            <h1 className="mt-4 text-xl font-extrabold tracking-tight text-[#082B70] sm:text-2xl">
              {nf.heading}
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-slate-600 sm:text-sm">
              {nf.subtitle}
            </p>

            {pathname && (
              <p className="mt-3 inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                <span className="font-medium">{nf.requestedPathLabel}</span>
                <code className="font-mono font-semibold text-[#082B70]">{pathname}</code>
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                asChild
                className="h-10 rounded-xl bg-gradient-to-r from-[#F58220] to-[#e66e0a] px-5 text-sm font-semibold text-white shadow-sm hover:brightness-105"
              >
                <Link to="/">
                  <Home className="h-4 w-4" aria-hidden />
                  {nf.goHomeBtn}
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                className="h-10 rounded-xl border-[#082B70]/25 px-5 text-sm font-semibold text-[#082B70] hover:bg-[#EEF5FF]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                {nf.goBackBtn}
              </Button>
            </div>

            <div className="mt-8 border-t border-slate-100 pt-6 text-left">
              <p className="mb-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                {nf.quickLinksTitle}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {nf.links.map((item, idx) => {
                  const Icon = LINK_ICONS[idx] || ChevronRight;
                  const linkProps =
                    item.to === "/info/verify"
                      ? { to: "/info/$page", params: { page: "verify" } }
                      : { to: item.to };
                  return (
                    <Link
                      key={item.to}
                      {...linkProps}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-[#f9fbff] px-4 py-3 transition hover:border-[#082B70]/35 hover:bg-[#EEF5FF]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-[#082B70] shadow-2xs ring-1 ring-[#082B70]/10">
                          <Icon className="h-4 w-4" aria-hidden />
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#082B70] sm:text-sm">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-slate-500">{item.desc}</p>
                        </div>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#082B70]"
                        aria-hidden
                      />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <AuthFeatureStrip />
    </section>
  );
}
