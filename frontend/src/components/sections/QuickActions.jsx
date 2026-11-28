import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  ChevronRight,
  FlaskConical,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useSite } from "@/i18n/useSite";

const colStyles = [
  {
    icon: Building2,
    barClass: "bg-[#f48221]",
    iconWrapClass: "bg-orange-50 text-[#e07016] ring-1 ring-orange-200/70",
  },
  {
    icon: ShieldCheck,
    barClass: "bg-[rgb(0,28,92)]",
    iconWrapClass: "bg-blue-50 text-[rgb(0,28,92)] ring-1 ring-blue-200/70",
  },
  {
    icon: FlaskConical,
    barClass: "bg-[#138808]",
    iconWrapClass: "bg-emerald-50 text-[#138808] ring-1 ring-emerald-200/70",
  },
  {
    icon: Users,
    barClass: "bg-[#e5a00d]",
    iconWrapClass: "bg-amber-50 text-[#b45309] ring-1 ring-amber-200/70",
  },
];

export function QuickActions() {
  const { t } = useSite();

  return (
    <section
      aria-label="Quick access"
      className="relative z-10 mx-auto mt-8 w-full px-4 sm:px-6 lg:px-10"
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {t.quickActions.map(({ title, subtitle, links }, i) => {
          const { icon: I, barClass, iconWrapClass } = colStyles[i];
          return (
            <div
              key={i}
              className="relative overflow-hidden rounded-xl border border-border/80 bg-card shadow-card transition-shadow hover:shadow-float"
            >
              <div className={`h-1.5 w-full ${barClass}`} aria-hidden />
              <div className="p-5 sm:p-6">
                <div className="mb-3 flex items-center gap-3">
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${iconWrapClass}`}
                  >
                    <I className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="text-base font-bold text-navy">{title}</h3>
                </div>
                <p className="mb-3.5 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
                <ul className="space-y-2">
                  {links.map((l) => (
                    <li key={l}>
                      <Link
                        to="/login"
                        className="group flex items-center justify-between gap-2 rounded-md py-0.5 text-sm text-foreground transition-colors hover:text-navy"
                      >
                        <span className="flex items-center gap-1.5">
                          <ChevronRight
                            className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-saffron"
                            aria-hidden
                          />
                          <span>{l}</span>
                        </span>
                        <ArrowRight
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-navy"
                          aria-hidden
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
