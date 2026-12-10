import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useCallback, useEffect } from "react";
import { AdminAuthContext } from "@/components/admin/AdminAuthContext";
import { AdminShell } from "@/components/admin/AdminShell";
import { ErrorBanner } from "@/components/admin/AdminUi";
import { useSite } from "@/i18n/useSite";
import { fetchMe, getStoredAuth, logout } from "@/services/auth";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard – MaanakSetu" },
      { name: "description", content: "MaanakSetu Administrator Control Panel." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayoutRoute,
});

function AdminLayoutRoute() {
  const { t } = useSite();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const storedAuth = typeof window !== "undefined" ? getStoredAuth() : { token: null, user: null };

  useEffect(() => {
    if (!storedAuth.token) {
      navigate({ to: "/login", replace: true });
    }
  }, [storedAuth.token, navigate]);

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchMe,
    enabled: Boolean(storedAuth.token),
    retry: false,
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (meQuery.isError) {
      const status = meQuery.error?.status;
      if (status === 401 || status === 403 || status === 404) {
        logout();
        queryClient.removeQueries({ queryKey: ["auth", "me"] });
        navigate({ to: "/login", replace: true });
      }
    }
  }, [meQuery.isError, meQuery.error, navigate, queryClient]);

  const user = meQuery.data?.user || null;

  useEffect(() => {
    if (!user) return;
    if (user.role !== "admin") {
      navigate({ to: "/login", replace: true });
      return;
    }
    if (user.mustChangePassword && pathname !== "/admin/profile") {
      navigate({ to: "/admin/profile", replace: true });
    }
  }, [user, pathname, navigate]);

  const refreshUser = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    await meQuery.refetch();
  }, [queryClient, meQuery]);

  const handleLogout = useCallback(() => {
    logout();
    queryClient.clear();
    navigate({ to: "/login", replace: true });
  }, [queryClient, navigate]);

  if (!storedAuth.token || meQuery.isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F5F7FB] px-4">
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-medium text-[#1F2A6B] shadow-2xs">
          <Loader2 className="h-4 w-4 animate-spin text-[#F28C28]" aria-hidden />
          <span>{t.adminPanel.loadingText}</span>
        </div>
      </div>
    );
  }

  if (meQuery.isError) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg items-center justify-center px-4">
        <ErrorBanner
          message={meQuery.error?.message || t.adminPanel.loadError}
          onRetry={() => meQuery.refetch()}
          retryLabel={t.adminPanel.retryBtn}
        />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <AdminAuthContext.Provider value={{ user, refreshUser }}>
      <AdminShell user={user} onLogout={handleLogout}>
        <Outlet />
      </AdminShell>
    </AdminAuthContext.Provider>
  );
}
