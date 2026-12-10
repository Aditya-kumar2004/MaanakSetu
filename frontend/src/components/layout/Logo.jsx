import { Link } from "@tanstack/react-router";
import { useSite } from "@/i18n/useSite";
import { cn } from "@/lib/utils";

export function Logo({ tone = "dark", className }) {
  const { t } = useSite();
  return (
    <Link
      to="/"
      className={cn("flex items-center gap-3 rounded-md", className)}
      aria-label="MaanakSetu home"
    >
      <span
        className={cn("grid place-items-center rounded-lg", tone === "light" && "bg-surface p-1.5")}
      >
        <img
          src="/images/maanaksetu-logo.webp"
          alt="MaanakSetu logo: scales of justice on a bridge"
          className="h-11 w-auto"
          width={420}
          height={336}
          loading="lazy"
          decoding="async"
        />
      </span>
      <span className="leading-tight">
        <span
          className={cn(
            "block text-xl font-bold",
            tone === "dark" ? "text-navy" : "text-navy-foreground",
          )}
        >
          {t.brand}
        </span>
        <span
          className={cn(
            "block text-xs font-hindi",
            tone === "dark" ? "text-muted-foreground" : "text-navy-foreground/80",
          )}
        >
          {t.brandTagline}
        </span>
      </span>
    </Link>
  );
}

export function PortalBrandLockup({
  to = "/",
  ariaLabel = "MaanakSetu home",
  compact = false,
  className,
}) {
  const { t } = useSite();
  return (
    <Link
      to={to}
      aria-label={ariaLabel}
      className={cn("flex min-w-0 items-center gap-2 sm:gap-3.5", className)}
    >
      {/* Left: Government / Ministry Emblem + Official Title */}
      <div className={cn("items-center gap-2", compact ? "hidden md:flex" : "hidden sm:flex")}>
        <img
          src="/images/ministry-emblem.png"
          alt="Government of India — Ministry of Consumer Affairs, Food and Public Distribution"
          className={cn(
            "w-auto shrink-0 object-contain",
            compact ? "h-10 sm:h-11" : "h-11 sm:h-12",
          )}
          width={152}
          height={268}
          decoding="async"
        />
        <div className="leading-[1.18] text-slate-900">
          <p className="text-[11px] font-bold whitespace-nowrap text-[#0f172a]">{t.ministryGov}</p>
          <p className="text-[10.5px] font-medium whitespace-nowrap text-slate-700">
            {t.ministryNameLine1}
          </p>
          <p className="text-[10.5px] font-medium whitespace-nowrap text-slate-700">
            {t.ministryNameLine2}
          </p>
        </div>
      </div>

      <span
        className={cn(
          "h-9 w-px shrink-0 bg-slate-300",
          compact ? "hidden md:block" : "hidden sm:block",
        )}
        aria-hidden
      />

      {/* Right: MaanakSetu Bridge/Scales Emblem + Crisp Portal Title */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
        <img
          src="/images/maanaksetu-logo.webp"
          alt="MaanakSetu bridge and weighing scales logo"
          className={cn("w-auto shrink-0 object-contain", compact ? "h-8 sm:h-10" : "h-9 sm:h-12")}
          width={420}
          height={336}
          decoding="async"
        />
        <div className="min-w-0 leading-tight">
          <span
            className={cn(
              "block truncate font-extrabold tracking-tight text-[#1F2A6B]",
              compact ? "text-base sm:text-xl" : "text-base sm:text-[22px]",
            )}
          >
            {t.brand}
          </span>
          <span className="block truncate text-[10px] font-medium text-slate-600 sm:whitespace-nowrap sm:text-[11.5px]">
            {t.portalSub}
          </span>
        </div>
      </div>
    </Link>
  );
}
