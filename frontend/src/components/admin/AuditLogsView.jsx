import { useQuery } from "@tanstack/react-query";
import { Eye, FileText, RotateCcw, Search, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  formatAuditActionLabel,
  formatAuditSummary,
  formatDateTime,
  formatEntityCategory,
  formatEntityLabel,
  formatMetadataEntries,
} from "@/components/admin/adminFormat";
import {
  AdminModal,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PaginationBar,
  StatusBadge,
  TableSkeleton,
} from "@/components/admin/AdminUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSite } from "@/i18n/useSite";
import { fetchAdminAuditLogs } from "@/services/admin";

const ACTION_OPTIONS = [
  "CREATE_USER",
  "CREATE_BUSINESS",
  "SUSPEND_USER",
  "ACTIVATE_USER",
  "RESET_USER_PASSWORD",
  "CHANGE_PASSWORD",
  "CREATE_TEST_CENTRE",
  "UPDATE_TEST_CENTRE",
  "UPDATE_GRIEVANCE_STATUS",
  "EXPORT_REPORT",
  "CREATE_NOTICE",
  "UPDATE_NOTICE",
  "PUBLISH_NOTICE",
  "UNPUBLISH_NOTICE",
  "DELETE_NOTICE",
  "SEED_ADMIN",
];

const ENTITY_OPTIONS = [
  "USER",
  "BUSINESS",
  "TEST_CENTRE",
  "GRIEVANCE",
  "REPORT",
  "NOTICE",
  "SYSTEM",
];

const INITIAL_QUERY = {
  page: 1,
  limit: 20,
  search: "",
  actor: "",
  action: "ALL",
  entityType: "ALL",
  dateFrom: "",
  dateTo: "",
};

export function AuditLogsView() {
  const { t } = useSite();
  const ap = t.adminPanel;
  const aCopy = ap.auditLogs;

  const [query, setQuery] = useState(INITIAL_QUERY);
  const [searchInput, setSearchInput] = useState("");
  const [actorInput, setActorInput] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    const trimmedSearch = searchInput.trim();
    const trimmedActor = actorInput.trim();
    if (trimmedSearch === query.search && trimmedActor === query.actor) return undefined;
    const timer = setTimeout(() => {
      setQuery((q) => ({ ...q, page: 1, search: trimmedSearch, actor: trimmedActor }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, actorInput, query.search, query.actor]);

  const listQuery = useQuery({
    queryKey: ["admin", "audit-logs", query],
    queryFn: () => fetchAdminAuditLogs(query),
  });

  const handleResetFilters = () => {
    setSearchInput("");
    setActorInput("");
    setQuery(INITIAL_QUERY);
  };

  const items = listQuery.data?.items || [];
  const pagination = listQuery.data?.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 };
  const selectedEntries = selectedLog ? formatMetadataEntries(selectedLog.metadata) : [];

  return (
    <div className="space-y-4">
      <PageHeader icon={FileText} title={aCopy.title} subtitle={aCopy.subtitle} />

      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={aCopy.searchPlaceholder}
              aria-label={aCopy.searchPlaceholder}
              className="h-9 pr-8 pl-9 text-xs"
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

          <Input
            type="search"
            value={actorInput}
            onChange={(e) => setActorInput(e.target.value)}
            placeholder={aCopy.actorPlaceholder}
            aria-label={aCopy.actorPlaceholder}
            className="h-9 text-xs lg:col-span-3"
          />

          <select
            aria-label="Action"
            value={query.action}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, action: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none lg:col-span-3"
          >
            <option value="ALL">{aCopy.allActions}</option>
            {ACTION_OPTIONS.map((act) => (
              <option key={act} value={act}>
                {formatAuditActionLabel(act)}
              </option>
            ))}
          </select>

          <select
            aria-label="Entity Type"
            value={query.entityType}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, entityType: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none lg:col-span-2"
          >
            <option value="ALL">{aCopy.allEntities}</option>
            {ENTITY_OPTIONS.map((ent) => (
              <option key={ent} value={ent}>
                {formatEntityCategory(ent)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-2.5">
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:gap-3">
            <label className="flex w-full items-center justify-between gap-1.5 text-xs font-medium text-slate-600 sm:w-auto sm:justify-start">
              <span className="shrink-0">{aCopy.dateFromLabel}:</span>
              <Input
                type="date"
                aria-label={aCopy.dateFromLabel}
                value={query.dateFrom}
                onChange={(e) => setQuery((q) => ({ ...q, page: 1, dateFrom: e.target.value }))}
                className="h-8 w-full max-w-[200px] text-xs sm:w-40"
              />
            </label>
            <label className="flex w-full items-center justify-between gap-1.5 text-xs font-medium text-slate-600 sm:w-auto sm:justify-start">
              <span className="shrink-0">{aCopy.dateToLabel}:</span>
              <Input
                type="date"
                aria-label={aCopy.dateToLabel}
                value={query.dateTo}
                onChange={(e) => setQuery((q) => ({ ...q, page: 1, dateTo: e.target.value }))}
                className="h-8 w-full max-w-[200px] text-xs sm:w-40"
              />
            </label>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleResetFilters}
            className="h-8 gap-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            {ap.clearBtn}
          </Button>
        </div>
      </div>

      {listQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : listQuery.isError ? (
        <ErrorBanner
          message={listQuery.error?.message || ap.loadError}
          onRetry={() => listQuery.refetch()}
          retryLabel={ap.retryBtn}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          {items.length === 0 ? (
            <EmptyState
              message={aCopy.emptyText}
              actionLabel={ap.clearBtn}
              onAction={handleResetFilters}
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full min-w-[900px] border-collapse text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 bg-[#EEF4FF] text-[11px] font-bold uppercase text-[#1F2A6B]">
                  <tr>
                    <th className="px-3.5 py-3">{ap.overview.auditHeaders.time}</th>
                    <th className="px-3.5 py-3">{ap.overview.auditHeaders.actor}</th>
                    <th className="px-3.5 py-3">{ap.overview.auditHeaders.action}</th>
                    <th className="px-3.5 py-3">{ap.overview.auditHeaders.entity}</th>
                    <th className="px-3.5 py-3">{ap.overview.auditHeaders.details}</th>
                    <th className="px-3.5 py-3">IP</th>
                    <th className="px-3.5 py-3 text-right">{ap.viewBtn}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/75">
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs text-slate-600">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-3.5 py-3 text-xs">
                        <p className="font-bold text-slate-900">{log.actorName || log.actorRole}</p>
                        <p className="text-[11px] text-slate-500">
                          {log.actorEmail || `Role: ${log.actorRole}`}
                        </p>
                      </td>
                      <td className="px-3.5 py-3">
                        <StatusBadge
                          value={log.actorRole}
                          label={formatAuditActionLabel(log.action)}
                        />
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs font-medium text-slate-700">
                        {formatEntityCategory(log.entityType)}
                      </td>
                      <td
                        className="max-w-xs truncate px-3.5 py-3 text-xs text-slate-700"
                        title={formatAuditSummary(log)}
                      >
                        {formatAuditSummary(log)}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-slate-500">
                        {log.ipAddress || "—"}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedLog(log)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden />
                          {aCopy.viewMetadata}
                        </Button>
                      </td>
                    </tr>
                  ))}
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
      )}

      <AdminModal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={aCopy.metadataTitle}
        subtitle={aCopy.metadataSubtitle}
        icon={ShieldCheck}
        maxWidthClass="max-w-2xl"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge
                  value={selectedLog.actorRole}
                  label={formatAuditActionLabel(selectedLog.action)}
                />
                <span className="text-[11px] font-medium text-slate-500">
                  {formatDateTime(selectedLog.createdAt)}
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-[#1F2A6B]">
                {formatAuditSummary(selectedLog)}
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                {selectedLog.actorName || selectedLog.actorRole}
                {selectedLog.actorEmail ? ` (${selectedLog.actorEmail})` : ""} •{" "}
                {formatEntityLabel(selectedLog.entityType, selectedLog.entityId)}
                {selectedLog.ipAddress ? ` • IP: ${selectedLog.ipAddress}` : ""}
              </p>
            </div>

            {selectedEntries.length > 0 && (
              <dl className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3.5 sm:grid-cols-2">
                {selectedEntries.map((entry) => (
                  <div key={entry.key} className="rounded-lg bg-slate-50 px-3 py-2">
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      {entry.label}
                    </dt>
                    <dd className="mt-0.5 break-all font-medium text-slate-800">{entry.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <details className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <summary className="cursor-pointer font-semibold text-[#1F2A6B]">
                Raw JSON payload
              </summary>
              <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-white p-2.5 font-mono text-[11px] text-slate-700 ring-1 ring-slate-200">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
