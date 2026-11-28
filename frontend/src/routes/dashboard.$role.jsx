import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";
import { getStoredAuth, logout, roles } from "@/services/auth";

export const Route = createFileRoute("/dashboard/$role")({
  head: () => ({
    meta: [
      { title: "Dashboard – MaanakSetu" },
      { name: "description", content: "Your MaanakSetu dashboard." },
      { property: "og:title", content: "Dashboard – MaanakSetu" },
      { property: "og:description", content: "Your MaanakSetu dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { t } = useSite();
  const navigate = useNavigate();
  const { role } = Route.useParams();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const auth = getStoredAuth();
    if (!auth.token || !auth.user) {
      navigate({ to: "/login" });
      return;
    }
    if (auth.user.role && auth.user.role !== role) {
      navigate({ to: "/dashboard/$role", params: { role: auth.user.role } });
      return;
    }
    setUser(auth.user);
  }, [navigate, role]);

  const label = t.loginPage.roles[role] ?? roles.find((r) => r.id === role)?.label ?? "User";

  return (
    <section className="mx-auto max-w-3xl px-4 py-24 text-center">
      <LayoutDashboard className="mx-auto h-12 w-12 text-navy" aria-hidden />
      <h1 className="mt-4 text-3xl font-bold text-navy">
        {label} {t.dashboard.suffix}
      </h1>
      {user ? (
        <p className="mt-3 font-medium text-foreground">
          {user.fullName} &bull; {user.email}
        </p>
      ) : null}
      <p className="mt-2 text-muted-foreground">{t.dashboard.demoMsg}</p>
      <Button
        type="button"
        variant="outline"
        className="mt-6"
        onClick={() => {
          logout();
          navigate({ to: "/login" });
        }}
      >
        {t.dashboard.signOut}
      </Button>
    </section>
  );
}
