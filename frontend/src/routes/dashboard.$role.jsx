import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  User,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const INITIAL_PAGINATION = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

const PAGE_SIZE_OPTIONS = [10, 20, 50];
const GRIEVANCE_STATUS_OPTIONS = ["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"];

function formatTemplate(template, values) {
  return Object.entries(values).reduce(
    (acc, [key, val]) => acc.replaceAll(`{${key}}`, String(val)),
    template,
  );
}

function normalizePagedResponse(response, fallbackPage = 1, fallbackLimit = 20) {
  const items = Array.isArray(response?.items) ? response.items : [];
  const p = response?.pagination;
  const total = Number.isFinite(p?.total) ? p.total : items.length;
  const limit = Number.isFinite(p?.limit) && p.limit > 0 ? p.limit : fallbackLimit;
  const totalPages =
    Number.isFinite(p?.totalPages) && p.totalPages >= 1
      ? p.totalPages
      : Math.max(1, Math.ceil(total / limit));
  const page = Number.isFinite(p?.page) && p.page >= 1 ? p.page : fallbackPage;
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: typeof p?.hasNextPage === "boolean" ? p.hasNextPage : page < totalPages,
      hasPrevPage: typeof p?.hasPrevPage === "boolean" ? p.hasPrevPage : page > 1,
    },
  };
}

function formatTimestamp(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return String(iso);
  }
}

function RecordsTable({ items, mode, copy, hasActiveFilters, onClearFilters }) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-10 text-center text-sm text-slate-500">
        <p>
          {hasActiveFilters
            ? copy.emptyFiltered
            : mode === "contacts"
              ? copy.emptyContacts
              : copy.emptyGrievances}
        </p>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearFilters}
            className="mt-3"
          >
            {copy.clearFilters}
          </Button>
        )}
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
  const [contactsState, setContactsState] = useState({ items: [], pagination: INITIAL_PAGINATION });
  const [grievancesState, setGrievancesState] = useState({
    items: [],
    pagination: INITIAL_PAGINATION,
  });
  const [contactsQuery, setContactsQuery] = useState({ page: 1, limit: 20, search: "" });
  const [grievancesQuery, setGrievancesQuery] = useState({
    page: 1,
    limit: 20,
    search: "",
    status: "ALL",
  });
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const requestSeqRef = useRef({ contacts: 0, grievances: 0 });
  const queriesRef = useRef({ contacts: contactsQuery, grievances: grievancesQuery });
  queriesRef.current = { contacts: contactsQuery, grievances: grievancesQuery };

  const loadTab = useCallback(
    async (tab, query, { silent = false } = {}) => {
      const seq = ++requestSeqRef.current[tab];
      if (!silent) {
        setLoading(true);
        setLoadError("");
      }
      try {
        const res =
          tab === "contacts" ? await fetchContactMessages(query) : await fetchGrievances(query);
        if (seq !== requestSeqRef.current[tab]) return;

        const normalized = normalizePagedResponse(res, query.page, query.limit);
        if (tab === "contacts") {
          setContactsState(normalized);
        } else {
          setGrievancesState(normalized);
        }
      } catch (err) {
        if (seq !== requestSeqRef.current[tab]) return;
        if (err?.status === 401) {
          logout();
          navigate({ to: "/login" });
          return;
        }
        setLoadError(err?.message || t.dashboard.loadError);
      } finally {
        if (!silent && seq === requestSeqRef.current[tab]) {
          setLoading(false);
        }
      }
    },
    [navigate, t.dashboard.loadError],
  );

  const loadBothTabs = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const { contacts, grievances } = queriesRef.current;
    const contactSeq = ++requestSeqRef.current.contacts;
    const grievanceSeq = ++requestSeqRef.current.grievances;
    try {
      const [contactRes, grievanceRes] = await Promise.all([
        fetchContactMessages(contacts),
        fetchGrievances(grievances),
      ]);
      if (contactSeq === requestSeqRef.current.contacts) {
        setContactsState(normalizePagedResponse(contactRes, contacts.page, contacts.limit));
      }
      if (grievanceSeq === requestSeqRef.current.grievances) {
        setGrievancesState(normalizePagedResponse(grievanceRes, grievances.page, grievances.limit));
      }
    } catch (err) {
      if (err?.status === 401) {
        logout();
        navigate({ to: "/login" });
        return;
      }
      setLoadError(err?.message || t.dashboard.loadError);
    } finally {
      setLoading(false);
    }
  }, [navigate, t.dashboard.loadError]);

  useEffect(() => {
    const auth = getStoredAuth();
    if (!auth.token || !auth.user) {
      navigate({ to: "/login" });
      return;
    }
    if (role === "admin" || auth.user.role === "admin") {
      navigate({
        to: auth.user.mustChangePassword ? "/admin/profile" : "/admin",
        replace: true,
      });
      return;
    }
    if (auth.user.role && auth.user.role !== role) {
      navigate({ to: "/dashboard/$role", params: { role: auth.user.role } });
      return;
    }
    setUser(auth.user);
    loadBothTabs();
  }, [navigate, role, loadBothTabs]);

  const applyActiveQuery = useCallback(
    (patch) => {
      if (activeTab === "contacts") {
        const next = { ...queriesRef.current.contacts, ...patch };
        setContactsQuery(next);
        loadTab("contacts", next);
      } else {
        const next = { ...queriesRef.current.grievances, ...patch };
        setGrievancesQuery(next);
        loadTab("grievances", next);
      }
    },
    [activeTab, loadTab],
  );

  useEffect(() => {
    if (!user) return;
    const trimmed = searchInput.trim();
    const activeSearch =
      activeTab === "contacts"
        ? queriesRef.current.contacts.search
        : queriesRef.current.grievances.search;
    if (trimmed === activeSearch) return;

    const timer = setTimeout(() => {
      applyActiveQuery({ page: 1, search: trimmed });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, activeTab, user, applyActiveQuery]);

  const handleTabSwitch = (nextTab) => {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setSearchInput(nextTab === "contacts" ? contactsQuery.search : grievancesQuery.search);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    const current = activeTab === "contacts" ? contactsQuery : grievancesQuery;
    if (trimmed === current.search && current.page === 1) return;
    applyActiveQuery({ page: 1, search: trimmed });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    if (activeTab === "contacts") {
      applyActiveQuery({ page: 1, search: "" });
    } else {
      applyActiveQuery({ page: 1, search: "", status: "ALL" });
    }
  };

  const label = t.loginPage.roles[role] ?? roles.find((r) => r.id === role)?.label ?? "User";
  const isStaff = role === "admin" || role === "officer";
  const activeState = activeTab === "contacts" ? contactsState : grievancesState;
  const activeQuery = activeTab === "contacts" ? contactsQuery : grievancesQuery;
  const { page, limit, total, totalPages, hasNextPage, hasPrevPage } = activeState.pagination;
  const hasActiveFilters =
    Boolean(activeQuery.search) || (activeTab === "grievances" && activeQuery.status !== "ALL");
  const fromRow = total === 0 ? 0 : (page - 1) * limit + 1;
  const toRow = total === 0 ? 0 : Math.min(page * limit, total);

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
            onClick={loadBothTabs}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
            {t.dashboard.refreshBtn}
          </Button>
        </div>
      </div>

      {role === "controller" && (
        <div className="mt-6 rounded-2xl border border-[#1F2A6B]/15 border-l-4 border-l-[#F28C28] bg-[#EEF5FF]/60 p-5 shadow-2xs">
          <h2 className="text-base font-bold text-[#1F2A6B]">
            {t.dashboard.controllerPlaceholderTitle}
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            {t.dashboard.controllerPlaceholderDesc}
          </p>
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={activeTab === "contacts" ? "default" : "outline"}
              onClick={() => handleTabSwitch("contacts")}
              className="gap-1.5"
            >
              <MessageSquareText className="h-4 w-4" aria-hidden />
              <span>
                {t.dashboard.contactsTab} ({contactsState.pagination.total})
              </span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === "grievances" ? "default" : "outline"}
              onClick={() => handleTabSwitch("grievances")}
              className="gap-1.5"
            >
              <AlertTriangle className="h-4 w-4" aria-hidden />
              <span>
                {t.dashboard.grievancesTab} ({grievancesState.pagination.total})
              </span>
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            {isStaff ? t.dashboard.allRecordsNote : t.dashboard.ownRecordsNote}
          </p>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
        >
          <div className="relative w-full min-w-0 sm:min-w-[220px] sm:flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.dashboard.searchPlaceholder}
              aria-label={t.dashboard.searchLabel}
              className="h-9 bg-white pr-8 pl-9 text-xs sm:text-sm"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  applyActiveQuery({ page: 1, search: "" });
                }}
                aria-label={t.dashboard.clearFilters}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "grievances" && (
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <span>{t.dashboard.statusLabel}:</span>
                <select
                  aria-label={t.dashboard.statusLabel}
                  value={grievancesQuery.status}
                  onChange={(e) => applyActiveQuery({ page: 1, status: e.target.value })}
                  className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#082B70] focus:outline-none"
                >
                  <option value="ALL">{t.dashboard.allStatuses}</option>
                  {GRIEVANCE_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {t.dashboard.statuses[st] ?? st}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span>{t.dashboard.perPageLabel}:</span>
              <select
                aria-label={t.dashboard.perPageLabel}
                value={activeQuery.limit}
                onChange={(e) => applyActiveQuery({ page: 1, limit: Number(e.target.value) || 20 })}
                className="h-9 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800 focus:border-[#082B70] focus:outline-none"
              >
                {PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <Button type="submit" size="sm" variant="secondary" disabled={loading}>
              {t.dashboard.searchBtn}
            </Button>

            {hasActiveFilters && (
              <Button type="button" size="sm" variant="ghost" onClick={handleClearFilters}>
                {t.dashboard.clearFilters}
              </Button>
            )}
          </div>
        </form>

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
            items={activeState.items}
            mode={activeTab}
            copy={t.dashboard}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
          />
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <p>
            {formatTemplate(t.dashboard.showingRange, {
              from: fromRow,
              to: toRow,
              total,
            })}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading || !hasPrevPage}
              onClick={() => applyActiveQuery({ page: Math.max(1, page - 1) })}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
              {t.dashboard.prevBtn}
            </Button>
            <span className="px-2 font-medium text-slate-700">
              {formatTemplate(t.dashboard.pageOf, { page, totalPages })}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading || !hasNextPage}
              onClick={() => applyActiveQuery({ page: page + 1 })}
            >
              {t.dashboard.nextBtn}
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
