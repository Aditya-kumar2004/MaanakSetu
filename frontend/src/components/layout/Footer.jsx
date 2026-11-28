import { Link } from "@tanstack/react-router";
import { Mail, MapPin, Phone, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";
import { Logo } from "./Logo";

export function Footer() {
  const { t } = useSite();
  const col = "space-y-2 text-sm text-navy-foreground/80";
  const link = "hover:text-saffron hover:underline";

  const quickLinks = [
    { page: "about", label: t.nav.about },
    { page: "services", label: t.nav.services },
    { page: "how-it-works", label: t.nav.how },
    { page: "verify", label: t.nav.verify },
    { page: "notices", label: t.nav.notices },
  ];

  return (
    <footer className="relative overflow-hidden bg-[rgb(44,82,167)] text-navy-foreground">
      <div className="relative overflow-hidden">
        <img
          src="/images/footerBg.webp"
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          width={1600}
          height={529}
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-bottom"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_38%_55%_at_11%_32%,rgba(135,180,255,0.44)_0%,rgba(92,145,248,0.18)_48%,transparent_76%),radial-gradient(ellipse_30%_50%_at_92%_20%,rgba(115,165,255,0.24)_0%,transparent_72%)]"
        />
        <div className="relative mx-auto grid w-full gap-10 px-4 pb-36 pt-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-10">
          <div className="space-y-4">
            <div className="relative inline-block">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-6 -z-10 rounded-full bg-sky-200/20 blur-2xl"
              />
              <Logo tone="light" />
            </div>
            <p className="text-sm text-navy-foreground/85">{t.footer.description}</p>
            <Button variant="outlineLight" size="sm" className="rounded-full px-4">
              <Share2 /> {t.footer.socialBtn}
            </Button>
            <div className="space-y-2.5 text-xs">
              <div>
                <span className="inline-block rounded-full bg-white/15 px-3.5 py-1.5 text-white/95 backdrop-blur-sm">
                  {t.footer.lastUpdated}
                </span>
              </div>
              <div className="flex items-center gap-2 text-navy-foreground/90">
                <span>{t.footer.visitors}</span>
                <span className="rounded bg-[#0b1325] px-2 py-0.5 font-mono font-semibold tracking-[0.2em] text-white">
                  2,48,915
                </span>
              </div>
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">{t.footer.quickLinksTitle}</h2>
            <ul className={col}>
              <li>
                <Link to="/" className={link}>
                  {t.homeLabel}
                </Link>
              </li>
              {quickLinks.map((q) => (
                <li key={q.page}>
                  <Link to="/info/$page" params={{ page: q.page }} className={link}>
                    {q.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">{t.footer.helpTitle}</h2>
            <ul className={col}>
              <li>
                <Link to="/info/$page" params={{ page: "faq" }} className={link}>
                  {t.footer.faq}
                </Link>
              </li>
              <li>
                <Link to="/info/$page" params={{ page: "help" }} className={link}>
                  {t.footer.help}
                </Link>
              </li>
              <li>
                <Link to="/contact" className={link}>
                  {t.footer.contactUs}
                </Link>
              </li>
              <li>
                <Link to="/info/$page" params={{ page: "grievance" }} className={link}>
                  {t.footer.grievance}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">{t.footer.contactTitle}</h2>
            <ul className={col}>
              <li className="flex gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-saffron" aria-hidden />
                {t.footer.address}
              </li>
              <li className="flex gap-2">
                <Phone className="h-4 w-4 shrink-0 text-saffron" aria-hidden />
                {t.footer.helpline}
              </li>
              <li className="flex gap-2">
                <Mail className="h-4 w-4 shrink-0 text-saffron" aria-hidden />
                support@maanaksetu.example
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="relative border-t border-navy-foreground/15 bg-[rgb(22,55,135)]">
        <div className="mx-auto flex w-full flex-col gap-2 px-4 py-4 text-xs text-navy-foreground/80 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-10">
          <p>{t.footer.copyright}</p>
          <div className="flex gap-4">
            <Link to="/info/$page" params={{ page: "terms" }} className={link}>
              {t.footer.terms}
            </Link>
            <Link to="/info/$page" params={{ page: "privacy" }} className={link}>
              {t.footer.privacy}
            </Link>
            <Link to="/info/$page" params={{ page: "feedback" }} className={link}>
              {t.footer.feedback}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
