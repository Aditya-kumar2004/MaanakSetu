import { Link, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileBadge2,
  FlaskConical,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Shield,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { UserAvatar } from "@/components/admin/AdminUi";
import { PortalBrandLockup } from "@/components/layout/Logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSite } from "@/i18n/useSite";
import { cn } from "@/lib/utils";

export function AdminShell({ user, onLogout, children }) {
  const { t, lang, setLang, scale, setScale } = useSite();
  const ap = t.adminPanel;
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const [collapsed, setCollapsed] = useState(() =>
    Boolean(user?.adminSettings?.sidebarCollapsedDefault),
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (typeof user?.adminSettings?.sidebarCollapsedDefault === "boolean") {
      setCollapsed(user.adminSettings.sidebarCollapsedDefault);
    }
  }, [user?.adminSettings?.sidebarCollapsedDefault]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const primaryNav = [
    { to: "/admin", exact: true, label: ap.nav.overview, icon: LayoutDashboard },
    { to: "/admin/users", label: ap.nav.users, icon: Users },
    { to: "/admin/businesses", label: ap.nav.businesses, icon: Building2 },
    { to: "/admin/test-centres", label: ap.nav.testCentres, icon: FlaskConical },
    { to: "/admin/grievances", label: ap.nav.grievances, icon: AlertTriangle },
    { to: "/admin/contact-messages", label: ap.nav.contactMessages, icon: Mail },
    { to: "/admin/reports", label: ap.nav.reports, icon: BarChart3 },
    { to: "/admin/audit-logs", label: ap.nav.auditLogs, icon: FileBadge2 },
    { to: "/admin/notices", label: ap.nav.notices, icon: Megaphone },
    { to: "/admin/profile", label: ap.nav.profile, icon: Lock },
  ];

  const comingSoonNav = [
    { to: "/admin/applications", label: ap.nav.applications, icon: CheckSquare },
    { to: "/admin/inspections", label: ap.nav.inspections, icon: ClipboardCheck },
    { to: "/admin/instruments", label: ap.nav.instruments, icon: Scale },
    { to: "/admin/certificates", label: ap.nav.certificates, icon: Award },
  ];

  const activeItem =
    [...primaryNav, ...comingSoonNav].find((item) =>
      item.exact ? pathname === item.to : pathname.startsWith(item.to),
    ) || primaryNav[0];

  const renderSidebarLinks = (isCollapsed, onNavigate, isDesktopBar = false) => (
    <div className="relative z-10 flex h-full flex-col">
      <div
        className={cn(
          "flex shrink-0 border-b border-white/10",
          isCollapsed
            ? "flex-col items-center justify-center gap-1.5 px-2 py-2.5"
            : "items-center justify-between gap-2 px-4 py-3",
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#F28C28]/15 text-[#F28C28]">
            <Shield className="h-5 w-5" aria-hidden />
          </span>
          {!isCollapsed && (
            <span className="text-base font-bold tracking-tight text-white">{ap.sidebarTitle}</span>
          )}
        </div>
        {isDesktopBar && !isCollapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label={ap.collapseSidebar}
            className="hidden rounded-lg p-1 text-white/65 transition hover:bg-white/10 hover:text-white lg:grid"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden />
          </button>
        )}
        {isDesktopBar && isCollapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label={ap.collapseSidebar}
            className="hidden rounded-lg p-1 text-white/75 transition hover:bg-white/10 hover:text-white lg:grid"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden />
          </button>
        )}
        {mobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-white/80 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        )}
      </div>

      <nav
        aria-label={ap.sidebarTitle}
        className="flex flex-1 flex-col overflow-y-auto [scrollbar-color:rgba(255,255,255,0.28)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/25 [&::-webkit-scrollbar-track]:bg-transparent"
      >
        <div className="space-y-0.5 px-2.5 pt-2.5">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            const lockedByMustChange =
              Boolean(user?.mustChangePassword) && item.to !== "/admin/profile";

            return (
              <Link
                key={item.to}
                to={lockedByMustChange ? "/admin/profile" : item.to}
                onClick={onNavigate}
                title={isCollapsed ? item.label : undefined}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-[#DCEBFF] font-bold text-[#172B6C] shadow-xs"
                    : lockedByMustChange
                      ? "text-white/45 hover:bg-white/5"
                      : "text-white/85 hover:bg-white/10 hover:text-white",
                  isCollapsed && "justify-center px-2",
                )}
              >
                <Icon
                  className={cn("h-4 w-4 shrink-0", isActive ? "text-[#172B6C]" : "text-white/80")}
                  aria-hidden
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          <div className="my-2 border-t border-white/15 pt-2">
            {comingSoonNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  title={isCollapsed ? `${item.label} (${ap.comingSoonBadge})` : undefined}
                  aria-disabled="true"
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl px-3 py-1 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-white/15 text-white"
                      : "text-white/60 hover:bg-white/10 hover:text-white/85",
                    isCollapsed && "justify-center px-2",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 opacity-75" aria-hidden />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCollapsed && (
                    <span className="shrink-0 rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/80">
                      {ap.comingSoonBadge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {!isCollapsed && (
          <div
            className="pointer-events-none relative mt-auto shrink-0 pt-2 select-none"
            style={{
              WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 18%)",
              maskImage: "linear-gradient(to bottom, transparent 0%, black 18%)",
            }}
          >
            <img
              src="/images/admin-sidebar-monument.jpg"
              alt=""
              aria-hidden
              className="block h-auto w-full object-contain"
            />
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[#F5F7FB] text-slate-900">
      {/* Full-width White Top Header spanning across Sidebar + Main Content like mockup */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={ap.collapseSidebar}
              className="shrink-0 rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>

            <PortalBrandLockup to="/admin" ariaLabel="MaanakSetu Admin home" compact />
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-3.5">
            {/* Bilingual Segmented Toggle matching screenshot */}
            <div
              role="group"
              aria-label="Language"
              className="inline-flex rounded-lg border border-slate-200 bg-[#F5F7FB] p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                className={cn(
                  "rounded-md px-2.5 py-1 font-semibold transition",
                  lang === "en"
                    ? "bg-[#1F2A6B] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#1F2A6B]",
                )}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={cn(
                  "font-hindi rounded-md px-2.5 py-1 font-semibold transition",
                  lang === "hi"
                    ? "bg-[#1F2A6B] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#1F2A6B]",
                )}
              >
                हिन्दी
              </button>
            </div>

            {/* Clean A- A A+ controls */}
            <div
              role="group"
              aria-label="Text size"
              className="hidden items-center gap-0.5 px-1 text-xs font-semibold text-slate-600 sm:flex"
            >
              <button
                type="button"
                onClick={() => setScale(scale - 12.5)}
                aria-label="Decrease text size"
                className="rounded px-1.5 py-1 transition hover:bg-slate-100 hover:text-[#1F2A6B]"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setScale(100)}
                aria-label="Reset text size"
                className="rounded px-1.5 py-1 font-bold text-[#1F2A6B] transition hover:bg-slate-100"
              >
                A
              </button>
              <button
                type="button"
                onClick={() => setScale(scale + 12.5)}
                aria-label="Increase text size"
                className="rounded px-1.5 py-1 transition hover:bg-slate-100 hover:text-[#1F2A6B]"
              >
                A+
              </button>
            </div>

            {/* Notifications icon placeholder */}
            <Popover open={notifOpen} onOpenChange={setNotifOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={ap.notificationsLabel}
                  className="relative grid h-9 w-9 place-items-center rounded-lg text-slate-700 transition hover:bg-slate-100"
                >
                  <Bell className="h-[18px] w-[18px]" aria-hidden />
                  <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 p-4 text-xs">
                <p className="font-bold text-[#1F2A6B]">{ap.notificationsLabel}</p>
                <p className="mt-1.5 text-slate-600">{ap.notificationsEmpty}</p>
              </PopoverContent>
            </Popover>

            <span className="hidden h-7 w-px bg-slate-200 sm:block" aria-hidden />

            {/* Profile menu */}
            <Popover open={profileOpen} onOpenChange={setProfileOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-xl px-2 py-1 text-left transition hover:bg-slate-100"
                >
                  <UserAvatar
                    name={user?.fullName || "Admin User"}
                    avatarUrl={user?.avatarUrl}
                    verified={Boolean(user?.emailVerified)}
                    verifiedTitle={ap.profile?.verifiedUser || "Verified User"}
                    size="sm"
                  />
                  <span className="hidden leading-tight sm:block">
                    <span className="block max-w-[180px] truncate text-xs font-bold text-[#1F2A6B]">
                      {user?.fullName || "Admin User"}
                    </span>
                    <span className="block text-[10.5px] text-slate-500">{ap.adminRoleTitle}</span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-56 p-1.5 text-xs">
                <div className="border-b border-slate-100 px-2.5 py-2">
                  <p className="font-bold text-[#1F2A6B]">{user?.fullName}</p>
                  <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
                </div>
                <Link
                  to="/admin/profile"
                  onClick={() => setProfileOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Lock className="h-3.5 w-3.5 text-[#1F2A6B]" aria-hidden />
                  <span>{ap.nav.profile}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-rose-700 hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden />
                  <span>{ap.signOut}</span>
                </button>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </header>

      {/* Two-Column Workspace Below Full-Width Header */}
      <div className="flex min-h-0 flex-1">
        {/* Desktop Sticky Collapsible Dark Navy Sidebar */}
        <aside
          className={cn(
            "relative hidden shrink-0 flex-col overflow-hidden bg-gradient-to-b from-[#0E2564] via-[#0B1F52] to-[#0B1F52] text-white transition-all duration-200 lg:sticky lg:top-[65px] lg:flex lg:h-[calc(100dvh-65px)]",
            collapsed ? "w-[74px]" : "w-[250px]",
          )}
        >
          {renderSidebarLinks(collapsed, () => {}, true)}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
            <div
              className="fixed inset-0 bg-slate-900/50"
              onClick={() => setMobileOpen(false)}
              aria-hidden
            />
            <aside className="relative z-10 flex h-full w-72 flex-col overflow-hidden bg-gradient-to-b from-[#0E2564] via-[#0B1F52] to-[#0B1F52] text-white shadow-2xl">
              {renderSidebarLinks(false, () => setMobileOpen(false), false)}
            </aside>
          </div>
        )}

        {/* Main Scroll Container */}
        <main
          id="main"
          tabIndex={-1}
          className="relative mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 outline-none sm:px-6 lg:px-8"
        >
          <div>
            {/* Must Change Password Forced Banner */}
            {user?.mustChangePassword && (
              <div
                role="alert"
                className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:text-sm"
              >
                <div>
                  <p className="font-bold">{ap.mustChangeBannerTitle}</p>
                  <p className="mt-0.5 text-xs text-amber-800">{ap.mustChangeBannerDesc}</p>
                </div>
                <CalendarClock className="h-5 w-5 shrink-0 text-[#F28C28]" aria-hidden />
              </div>
            )}

            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="mb-3 flex items-center gap-1.5 text-xs text-slate-500"
            >
              <Link
                to="/admin"
                className="flex items-center gap-1 font-medium text-[#1F2A6B] hover:underline"
              >
                <Home className="h-3.5 w-3.5" aria-hidden />
                <span>{ap.adminCrumb}</span>
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden />
              <span className="font-semibold text-slate-700">{activeItem.label}</span>
            </nav>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
