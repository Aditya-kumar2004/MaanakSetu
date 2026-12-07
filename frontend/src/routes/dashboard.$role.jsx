import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MessageSquareText,
  Phone,
  RefreshCw,
  User,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";
import { getStoredAuth, logout, roles } from "@/services/auth";
import { fetchContactMessages } from "@/services/contact";
import { fetchGrievances } from "@/services/grievance";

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

function formatTimestamp(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return String(iso);
  }
}

function RecordsTable({ items, mode, copy }) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
        {mode === "contacts" ? copy.emptyContacts : copy.emptyGrievances}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[760px] border-collapse text-left text-xs sm:text-sm">
        <thead className="border-b border-slate-200 bg-[#f8fbff] text-[11px] font-bold uppercase tracking-wide text-[#082B70]">
          <tr>
            <th className="px-4 py-3">{copy.headers.refDate}</th>
            <th className="px-4 py-3">{copy.headers.userInfo}</th>
            <th className="px-4 py-3">{copy.headers.topic}</th>
            <th className="px-4 py-3">{copy.headers.message}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((row) => {
            const topic = mode === "contacts" ? row.subject : row.category;
            return (
              <tr key={row.id} className="align-top transition-colors hover:bg-slate-50/80">
                <td className="px-4 py-3 whitespace-nowrap">
                  <p className="font-mono text-xs font-bold text-[#082B70]">
                    {row.reference_code || `#${row.id}`}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {formatTimestamp(row.created_at)}
                  </p>
                  {mode === "grievances" && row.status && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {row.status}
                      </span>
                      {row.verification_method && (
                        <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          {row.verification_method}
                        </span>
                      )}
                    </div>
                  )}
                </td>

                <td className="px-4 py-3">
                  <p className="flex items-center gap-1.5 font-bold text-slate-900">
                    <User className="h-3.5 w-3.5 shrink-0 text-[#082B70]" aria-hidden />
                    <span>{row.full_name}</span>
                    {row.user_role ? (
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#082B70]">
                        {row.user_role}
                      </span>
                    ) : (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        {copy.guestBadge}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                    <Mail className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                    <span>{row.email}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                    <Phone className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                    <span>{row.mobile || "—"}</span>
                  </p>
                  {row.business_name && (
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Building2 className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                      <span>
                        {row.business_name}
                        {row.district || row.state
                          ? ` (${[row.district, row.state].filter(Boolean).join(", ")})`
                          : ""}
                      </span>
                    </p>
                  )}
                </td>

                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-800">{topic}</p>
                  {mode === "grievances" && row.certificate_id && (
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      ID: {row.certificate_id}
                    </p>
                  )}
                </td>

                <td className="max-w-md px-4 py-3 text-slate-700 whitespace-pre-wrap break-words">
                  {row.message}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Dashboard() {
  const { t } = useSite();
  const navigate = useNavigate();
  const { role } = Route.useParams();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("contacts");
  const [contacts, setContacts] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [contactRes, grievanceRes] = await Promise.all([
        fetchContactMessages(),
        fetchGrievances(),
      ]);
      setContacts(Array.isArray(contactRes.items) ? contactRes.items : []);
      setGrievances(Array.isArray(grievanceRes.items) ? grievanceRes.items : []);
    } catch (err) {
      setLoadError(err?.message || t.dashboard.loadError);
    } finally {
      setLoading(false);
    }
  }, [t.dashboard.loadError]);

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
    loadRecords();
  }, [navigate, role, loadRecords]);

  const label = t.loginPage.roles[role] ?? roles.find((r) => r.id === role)?.label ?? "User";
  const isStaff = role === "admin" || role === "officer";

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#082B70] text-white">
            <LayoutDashboard className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-[#082B70] sm:text-2xl">
              {label} {t.dashboard.suffix}
            </h1>
            {user && (
              <p className="text-xs font-medium text-slate-600 sm:text-sm">
                {user.fullName} &bull; {user.email}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadRecords}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
            {t.dashboard.refreshBtn}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              logout();
              navigate({ to: "/login" });
            }}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden />
            {t.dashboard.signOut}
          </Button>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={activeTab === "contacts" ? "default" : "outline"}
              onClick={() => setActiveTab("contacts")}
              className="gap-1.5"
            >
              <MessageSquareText className="h-4 w-4" aria-hidden />
              <span>
                {t.dashboard.contactsTab} ({contacts.length})
              </span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === "grievances" ? "default" : "outline"}
              onClick={() => setActiveTab("grievances")}
              className="gap-1.5"
            >
              <AlertTriangle className="h-4 w-4" aria-hidden />
              <span>
                {t.dashboard.grievancesTab} ({grievances.length})
              </span>
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            {isStaff ? t.dashboard.allRecordsNote : t.dashboard.ownRecordsNote}
          </p>
        </div>

        {loadError && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
          >
            {loadError}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            <span>Loading...</span>
          </div>
        ) : (
          <RecordsTable
            items={activeTab === "contacts" ? contacts : grievances}
            mode={activeTab}
            copy={t.dashboard}
          />
        )}
      </div>
    </section>
  );
}
