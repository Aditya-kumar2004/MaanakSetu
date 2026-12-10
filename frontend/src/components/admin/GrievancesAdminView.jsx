import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileSearch,
  Mail,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { formatDateTime } from "@/components/admin/adminFormat";
import {
  AdminDrawer,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PaginationBar,
  StatusBadge,
  TableSkeleton,
} from "@/components/admin/AdminUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSite } from "@/i18n/useSite";
import { cn } from "@/lib/utils";
import {
  fetchAdminGrievanceDetail,
  fetchAdminGrievances,
  fetchAdminOverview,
  updateAdminGrievanceStatus,
} from "@/services/admin";

const INITIAL_QUERY = { page: 1, limit: 10, search: "", status: "ALL" };

export function GrievancesAdminView() {
  const { t } = useSite();
  const ap = t.adminPanel;
  const gCopy = ap.grievances;
  const queryClient = useQueryClient();

  const [query, setQuery] = useState(INITIAL_QUERY);
  const [searchInput, setSearchInput] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === query.search) return undefined;
    const timer = setTimeout(() => {
      setQuery((q) => ({ ...q, page: 1, search: trimmed }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, query.search]);

  const overviewQuery = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: fetchAdminOverview,
  });

  const listQuery = useQuery({
    queryKey: ["admin", "grievances", query],
    queryFn: () => fetchAdminGrievances(query),
  });

  const detailQuery = useQuery({
    queryKey: ["admin", "grievance-detail", selectedId],
    queryFn: () => fetchAdminGrievanceDetail(selectedId),
    enabled: Boolean(selectedId),
  });

  const allowedNext = useMemo(
    () => detailQuery.data?.allowedNextStatuses || [],
    [detailQuery.data?.allowedNextStatuses],
  );
  useEffect(() => {
    if (allowedNext.length > 0 && !allowedNext.includes(nextStatus)) {
      setNextStatus(allowedNext[0]);
    } else if (allowedNext.length === 0) {
      setNextStatus("");
    }
  }, [allowedNext, nextStatus]);

  const statusMutation = useMutation({
    mutationFn: ({ id, status, remarksText }) =>
      updateAdminGrievanceStatus(id, { status, remarks: remarksText }),
    onSuccess: (res) => {
      toast.success(res.message);
      setRemarks("");
      queryClient.invalidateQueries({ queryKey: ["admin", "grievances"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "grievance-detail", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const handleResetFilters = () => {
    setSearchInput("");
    setQuery(INITIAL_QUERY);
  };

  const counts = overviewQuery.data?.counts || {};
  const byStatus = counts.grievancesByStatus || {};
  const kpiCards = [
    {
      statusKey: "ALL",
      label: ap.overview.totalGrievances,
      value: counts.totalGrievances ?? 0,
      icon: AlertTriangle,
      cardBg: "bg-[#EAF2FF]/80 border-[#C7DCFF]",
      iconCls: "bg-white text-[#1F4BB8]",
    },
    {
      statusKey: "OPEN",
      label: t.dashboard.statuses.OPEN,
      value: byStatus.OPEN ?? 0,
      icon: Clock,
      cardBg: "bg-[#EAF9EF]/80 border-[#BCECCB]",
      iconCls: "bg-white text-[#1E9E4A]",
    },
    {
      statusKey: "IN_REVIEW",
      label: t.dashboard.statuses.IN_REVIEW,
      value: byStatus.IN_REVIEW ?? 0,
      icon: FileSearch,
      cardBg: "bg-[#FFF3E4]/85 border-[#FDE0B8]",
      iconCls: "bg-white text-[#F28C28]",
    },
    {
      statusKey: "RESOLVED",
      label: t.dashboard.statuses.RESOLVED,
      value: byStatus.RESOLVED ?? 0,
      icon: CheckCircle2,
      cardBg: "bg-[#F3EDFF]/80 border-[#DFD2FF]",
      iconCls: "bg-white text-[#7C3AED]",
    },
  ];

  const items = listQuery.data?.items || [];
  const pagination = listQuery.data?.pagination || {
    page: query.page,
    limit: query.limit,
    total: 0,
    totalPages: 1,
  };

  return (
    <div className="space-y-4">
      <PageHeader icon={AlertTriangle} title={gCopy.title} subtitle={gCopy.subtitle} />

      {/* 4 Summary Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map(({ statusKey, label, value, icon: Icon, cardBg, iconCls }) => {
          const isSelected = query.status === statusKey;
          return (
            <button
              key={statusKey}
              type="button"
              onClick={() =>
                setQuery((q) => ({
                  ...q,
                  page: 1,
                  status: statusKey === "ALL" ? "ALL" : q.status === statusKey ? "ALL" : statusKey,
                }))
              }
              className={cn(
                "flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left transition hover:shadow-sm",
                cardBg,
                isSelected && statusKey !== "ALL" && "ring-2 ring-[#1F2A6B]",
              )}
            >
              <span
                className={cn(
                  "grid h-11 w-11 shrink-0 place-items-center rounded-full shadow-2xs",
                  iconCls,
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-2xl leading-tight font-extrabold text-[#1F2A6B]">
                  {overviewQuery.isLoading ? "—" : value}
                </p>
                <p className="truncate text-xs font-semibold text-slate-700">{label}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Unified Card: Filter Bar + Table + Pagination */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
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
              className="h-9 pr-8 pl-9 text-xs sm:text-sm"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label={ap.clearBtn}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>

          <select
            aria-label={t.dashboard.statusLabel}
            value={query.status}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, status: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{t.dashboard.allStatuses}</option>
            {["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"].map((st) => (
              <option key={st} value={st}>
                {t.dashboard.statuses[st] ?? st}
              </option>
            ))}
          </select>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleResetFilters}
            className="h-9 gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            {ap.clearBtn}
          </Button>
        </div>

        {listQuery.isLoading ? (
          <TableSkeleton rows={6} />
        ) : listQuery.isError ? (
          <ErrorBanner
            message={listQuery.error?.message || ap.loadError}
            onRetry={() => listQuery.refetch()}
            retryLabel={ap.retryBtn}
          />
        ) : items.length === 0 ? (
          <EmptyState
            message={t.dashboard.emptyGrievances}
            actionLabel={ap.clearBtn}
            onAction={handleResetFilters}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-[#EEF4FF] text-[11px] font-bold uppercase tracking-wide text-[#1F2A6B]">
                <tr>
                  <th className="w-12 px-3.5 py-3">#</th>
                  <th className="px-3.5 py-3">{t.dashboard.headers.refDate}</th>
                  <th className="px-3.5 py-3">{t.dashboard.headers.userInfo}</th>
                  <th className="px-3.5 py-3">{t.dashboard.headers.topic}</th>
                  <th className="px-3.5 py-3">{t.dashboard.statusLabel}</th>
                  <th className="px-3.5 py-3 text-right">{ap.users.headers.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((g, idx) => {
                  const rowNum = (pagination.page - 1) * pagination.limit + idx + 1;
                  return (
                    <tr key={g.id} className="hover:bg-slate-50/75">
                      <td className="px-3.5 py-3 text-xs font-semibold text-slate-500">{rowNum}</td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <p className="font-mono text-xs font-bold text-[#1F2A6B]">
                          {g.reference_code || `#${g.id}`}
                        </p>
                        <p className="text-[11px] text-slate-500">{formatDateTime(g.created_at)}</p>
                      </td>
                      <td className="px-3.5 py-3">
                        <p className="font-bold text-slate-900">{g.full_name}</p>
                        <p className="flex items-center gap-1 text-xs text-slate-600">
                          <Mail className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                          <span className="truncate">{g.email}</span>
                        </p>
                      </td>
                      <td className="px-3.5 py-3 text-xs">
                        <p className="font-semibold text-slate-800">{g.category}</p>
                        <p className="max-w-xs truncate text-slate-500">{g.message}</p>
                      </td>
                      <td className="px-3.5 py-3">
                        <StatusBadge
                          value={g.status}
                          label={t.dashboard.statuses[g.status] ?? g.status}
                          showDot
                        />
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRemarks("");
                            setSelectedId(g.id);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden />
                          {ap.viewBtn}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar
          pagination={pagination}
          copy={t.dashboard}
          loading={listQuery.isFetching}
          onPageChange={(p) => setQuery((q) => ({ ...q, page: p }))}
          onLimitChange={(lim) => setQuery((q) => ({ ...q, page: 1, limit: lim }))}
        />
      </div>

      {/* Grievance Detail + Status Transition Drawer */}
      <AdminDrawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={gCopy.detailTitle}
      >
        {detailQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : detailQuery.isError ? (
          <ErrorBanner message={detailQuery.error?.message || ap.loadError} />
        ) : (
          detailQuery.data?.grievance && (
            <div className="space-y-5 text-xs sm:text-sm">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm font-bold text-[#1F2A6B]">
                    {detailQuery.data.grievance.reference_code}
                  </p>
                  <StatusBadge
                    value={detailQuery.data.grievance.status}
                    label={
                      t.dashboard.statuses[detailQuery.data.grievance.status] ??
                      detailQuery.data.grievance.status
                    }
                    showDot
                  />
                </div>
                <p className="mt-2 font-bold text-slate-900">
                  {detailQuery.data.grievance.full_name} ({detailQuery.data.grievance.email})
                </p>
                <p className="mt-1 break-words [overflow-wrap:anywhere] text-xs text-slate-600">
                  {detailQuery.data.grievance.category}
                  {detailQuery.data.grievance.certificate_id
                    ? ` • Cert ID: ${detailQuery.data.grievance.certificate_id}`
                    : ""}
                </p>
                <p className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed break-words [overflow-wrap:anywhere] text-slate-800 whitespace-pre-wrap">
                  {detailQuery.data.grievance.message}
                </p>
              </div>

              {/* Status Update Form */}
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-3 text-sm font-bold text-[#1F2A6B]">{gCopy.updateStatusTitle}</h3>
                {allowedNext.length === 0 ? (
                  <p className="text-xs text-slate-500">{gCopy.noTransitions}</p>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      statusMutation.mutate({
                        id: detailQuery.data.grievance.id,
                        status: nextStatus,
                        remarksText: remarks.trim(),
                      });
                    }}
                    className="space-y-3"
                  >
                    <div className="space-y-1">
                      <Label htmlFor="grv-next-status">{gCopy.nextStatusLabel}</Label>
                      <select
                        id="grv-next-status"
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value)}
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm font-medium focus:border-[#1F2A6B] focus:outline-none"
                      >
                        {allowedNext.map((st) => (
                          <option key={st} value={st}>
                            {t.dashboard.statuses[st] ?? st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="grv-remarks">{gCopy.remarksLabel}</Label>
                      <Textarea
                        id="grv-remarks"
                        rows={3}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder={gCopy.remarksPlaceholder}
                        required
                        minLength={3}
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={statusMutation.isPending || remarks.trim().length < 3}
                      className="bg-[#F28C28] text-white hover:bg-[#d97719]"
                    >
                      {gCopy.updateBtn}
                    </Button>
                  </form>
                )}
              </div>

              {/* Timeline */}
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-3 text-sm font-bold text-[#1F2A6B]">{gCopy.timelineTitle}</h3>
                {(detailQuery.data.history || []).length === 0 ? (
                  <p className="text-xs text-slate-500">{gCopy.timelineEmpty}</p>
                ) : (
                  <ul className="space-y-3">
                    {detailQuery.data.history.map((h) => (
                      <li
                        key={h.id}
                        className="relative border-l-2 border-[#1F2A6B]/30 pl-4 text-xs"
                      >
                        <span
                          className="absolute top-1.5 -left-[5px] h-2 w-2 rounded-full bg-[#1F2A6B]"
                          aria-hidden
                        />
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800">
                          <StatusBadge value={h.oldStatus} showDot />
                          <span>&rarr;</span>
                          <StatusBadge value={h.newStatus} showDot />
                        </div>
                        <p className="mt-1 break-words text-slate-700">{h.remarks}</p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock className="h-3 w-3" aria-hidden />
                          <span>
                            {formatDateTime(h.createdAt)} •{" "}
                            {h.updatedByName || h.updatedByRole || "Administrator"}
                          </span>
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )
        )}
      </AdminDrawer>
    </div>
  );
}
