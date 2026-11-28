import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";

function useNavItems() {
  const { t } = useSite();
  return [
    { label: t.nav.home, to: "/" },
    { label: t.nav.about, page: "about" },
    { label: t.nav.services, page: "services" },
    { label: t.nav.how, page: "how-it-works" },
    { label: t.nav.verify, page: "verify" },
    { label: t.nav.notices, page: "notices" },
    { label: t.nav.contact, to: "/contact" },
  ];
}

function NavLink({ item, onClick }) {
  const cls =
    "whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-navy";
  const active = "bg-[#EEF5FF] font-bold text-[#082B70]";
  if ("to" in item)
    return (
      <Link
        to={item.to}
        className={cls}
        activeProps={{ className: active }}
        activeOptions={{ exact: item.to === "/" }}
        onClick={onClick}
      >
        {item.label}
      </Link>
    );
  return (
    <Link
      to="/info/$page"
      params={{ page: item.page }}
      className={cls}
      activeProps={{ className: active }}
      onClick={onClick}
    >
      {item.label}
    </Link>
  );
}

export function Header() {
  const { t } = useSite();
  const navigate = useNavigate();
  const items = useNavItems();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  function handlePortalSearch(e) {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;

    if (q.includes("notice") || q.includes("circular") || q.includes("order")) {
      navigate({ to: "/info/$page", params: { page: "notices" } });
    } else if (q.includes("contact") || q.includes("phone") || q.includes("email")) {
      navigate({ to: "/contact" });
    } else if (q.includes("faq") || q.includes("help") || q.includes("question")) {
      navigate({ to: "/info/$page", params: { page: "faq" } });
    } else if (q.includes("about")) {
      navigate({ to: "/info/$page", params: { page: "about" } });
    } else if (q.includes("service")) {
      navigate({ to: "/info/$page", params: { page: "services" } });
    } else if (q.includes("how") || q.includes("step")) {
      navigate({ to: "/info/$page", params: { page: "how-it-works" } });
    } else {
      navigate({ to: "/info/$page", params: { page: "verify" } });
    }
    setSearchQuery("");
  }
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full items-center justify-between gap-3 px-4 py-1.5 sm:px-6 lg:px-10">
        <Link to="/" aria-label="MaanakSetu home" className="shrink-0">
          <img
            src="/images/ministry-maanaksetu-lockup.png"
            alt="Ministry of Consumer Affairs, Food and Public Distribution and MaanakSetu – Trust in Every Measurement"
            className="h-11 w-auto sm:h-12"
            width={600}
            height={160}
            fetchPriority="high"
            decoding="async"
          />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
          {items.map((i) => (
            <NavLink key={i.label} item={i} />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <form onSubmit={handlePortalSearch} className="hidden w-44 md:block lg:w-52">
            <label className="relative block">
              <span className="sr-only">{t.search}</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.search}
                className="h-9 w-full rounded-md border border-input bg-background pl-3 pr-8 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-navy"
              />
              <Search
                className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </label>
          </form>
          <div className="hidden items-center gap-1.5 sm:flex">
            <Button asChild size="sm" variant="success">
              <Link to="/register">{t.register}</Link>
            </Button>
            <Button asChild size="sm" variant="saffron">
              <Link to="/login">{t.login}</Link>
            </Button>
          </div>
          <button
            className="rounded-md p-2 xl:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Mobile" className="border-t border-border bg-surface xl:hidden">
          <div className="mx-auto flex w-full flex-col px-4 py-2 sm:px-6 lg:px-10">
            {items.map((i) => (
              <NavLink key={i.label} item={i} onClick={() => setOpen(false)} />
            ))}
            <div className="mt-2 flex gap-2 sm:hidden">
              <Button asChild variant="success" className="flex-1">
                <Link to="/register">{t.register}</Link>
              </Button>
              <Button asChild variant="saffron" className="flex-1">
                <Link to="/login">{t.login}</Link>
              </Button>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
