import { Link, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PortalBrandLockup } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";
import { getPostLoginRoute, logout, useAuthSession } from "@/services/auth";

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
  const { isAuthenticated, user } = useAuthSession();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dashboardRoute = isAuthenticated ? getPostLoginRoute(user) : null;

  function handleLogout() {
    logout();
    setOpen(false);
    toast.success(t.loggedOutSuccess);
    navigate({ to: "/login" });
  }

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
        <PortalBrandLockup to="/" ariaLabel="MaanakSetu home" compact />

        <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
          {items.map((i) => (
            <NavLink key={i.label} item={i} />
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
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
            {isAuthenticated && dashboardRoute ? (
              <>
                <Button
                  asChild
                  size="sm"
                  variant="success"
                  title={user?.fullName ? `${user.fullName} (${user.role})` : undefined}
                >
                  <Link {...dashboardRoute}>
                    <LayoutDashboard className="h-3.5 w-3.5" aria-hidden />
                    {t.dashboardBtn}
                  </Link>
                </Button>
                <Button type="button" size="sm" variant="saffron" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" aria-hidden />
                  {t.logout}
                </Button>
              </>
            ) : (
              <>
                <Button asChild size="sm" variant="success">
                  <Link to="/register">{t.register}</Link>
                </Button>
                <Button asChild size="sm" variant="saffron">
                  <Link to="/login">{t.login}</Link>
                </Button>
              </>
            )}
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
          <div className="mx-auto flex w-full flex-col px-4 py-2.5 sm:px-6 lg:px-10">
            <form
              onSubmit={(e) => {
                handlePortalSearch(e);
                setOpen(false);
              }}
              className="mb-2 md:hidden"
            >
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
            {items.map((i) => (
              <NavLink key={i.label} item={i} onClick={() => setOpen(false)} />
            ))}
            <div className="mt-2 flex gap-2 sm:hidden">
              {isAuthenticated && dashboardRoute ? (
                <>
                  <Button asChild variant="success" className="flex-1">
                    <Link {...dashboardRoute} onClick={() => setOpen(false)}>
                      <LayoutDashboard className="h-4 w-4" aria-hidden />
                      {t.dashboardBtn}
                    </Link>
                  </Button>
                  <Button type="button" variant="saffron" className="flex-1" onClick={handleLogout}>
                    <LogOut className="h-4 w-4" aria-hidden />
                    {t.logout}
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild variant="success" className="flex-1">
                    <Link to="/register" onClick={() => setOpen(false)}>
                      {t.register}
                    </Link>
                  </Button>
                  <Button asChild variant="saffron" className="flex-1">
                    <Link to="/login" onClick={() => setOpen(false)}>
                      {t.login}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
