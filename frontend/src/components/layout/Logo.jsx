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
