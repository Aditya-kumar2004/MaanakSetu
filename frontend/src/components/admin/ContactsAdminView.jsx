import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Eye, Mail, Phone, RotateCcw, Search, Send, X } from "lucide-react";
import { useEffect, useState } from "react";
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
  fetchAdminContactDetail,
  fetchAdminContacts,
  replyAdminContactMessage,
} from "@/services/admin";

const INITIAL_QUERY = {
  page: 1,
  limit: 10,
  search: "",
  status: "ALL",
  subject: "ALL",
  sort: "newest",
};

const SORT_OPTION_KEYS = [
  "newest",
  "oldest",
  "pending_first",
  "replied_first",
  "name_asc",
  "subject_asc",
];

export function ContactsAdminView() {
  const { t } = useSite();
  const ap = t.adminPanel;
  const cCopy = ap.contacts;
  const queryClient = useQueryClient();

  const [query, setQuery] = useState(INITIAL_QUERY);
  const [searchInput, setSearchInput] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [replySubject, setReplySubject] = useState("");
  const [replyMessage, setReplyMessage] = useState("");

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === query.search) return undefined;
    const timer = setTimeout(() => {
      setQuery((q) => ({ ...q, page: 1, search: trimmed }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, query.search]);

  const listQuery = useQuery({
    queryKey: ["admin", "contacts", query],
    queryFn: () => fetchAdminContacts(query),
    placeholderData: (prev) => prev,
  });

  const detailQuery = useQuery({
    queryKey: ["admin", "contact-detail", selectedId],
    queryFn: () => fetchAdminContactDetail(selectedId),
    enabled: Boolean(selectedId),
  });

  const detail = detailQuery.data?.contactMessage || null;
  const replies = detailQuery.data?.replies || [];

  useEffect(() => {
    setReplyMessage("");
    if (detail) {
      const refTag = detail.reference_code ? ` (${detail.reference_code})` : "";
      setReplySubject(`Re: ${detail.subject || "MaanakSetu Enquiry"}${refTag}`);
    } else {
      setReplySubject("");
    }
  }, [selectedId, detail]);

  const replyMutation = useMutation({
    mutationFn: ({ id, subject, message }) => replyAdminContactMessage(id, { subject, message }),
    onSuccess: (res) => {
      if (res.emailSent) {
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
      setReplyMessage("");
      queryClient.invalidateQueries({ queryKey: ["admin", "contact-detail", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "contacts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const handleReplySubmit = (e) => {
    e.preventDefault();
    if (!detail) return;
    if (replyMessage.trim().length < 5) {
      toast.error(cCopy.replyValidationError);
      return;
    }
    replyMutation.mutate({
      id: detail.id,
      subject: replySubject.trim(),
      message: replyMessage.trim(),
    });
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setQuery(INITIAL_QUERY);
  };

  const items = listQuery.data?.items || [];
  const summary = listQuery.data?.summary || {
    total: listQuery.data?.pagination?.total ?? items.length,
    pending: items.filter((c) => Number(c.reply_count || 0) === 0).length,
    replied: items.filter((c) => Number(c.reply_count || 0) > 0).length,
  };
  const subjects = listQuery.data?.subjects || [];
  const pagination = listQuery.data?.pagination || {
    page: query.page,
    limit: query.limit,
    total: 0,
    totalPages: 1,
  };

  const kpiCards = [
    {
      statusKey: "ALL",
      label: cCopy.cards?.total || "Total Enquiries",
      value: summary.total ?? 0,
      icon: Mail,
      cardBg: "bg-[#F5F9FF] border-[#C7DCFF]",
      iconCls: "bg-white text-[#1F4BB8]",
    },
    {
      statusKey: "PENDING",
      label: cCopy.cards?.pending || cCopy.statusPending,
      value: summary.pending ?? 0,
      icon: Clock,
      cardBg: "bg-[#FFF3E4]/85 border-[#FDE0B8]",
      iconCls: "bg-white text-[#F28C28]",
    },
    {
      statusKey: "REPLIED",
      label: cCopy.cards?.replied || cCopy.statusReplied,
      value: summary.replied ?? 0,
      icon: CheckCircle2,
      cardBg: "bg-[#EAF9EF]/85 border-[#BCECCB]",
      iconCls: "bg-white text-[#1E9E4A]",
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader icon={Mail} title={cCopy.title} subtitle={cCopy.subtitle} />

      {/* 3 Interactive Summary Cards (All / Awaiting Reply / Replied) */}
      <div className="grid gap-3.5 sm:grid-cols-3">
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
                  {listQuery.isLoading ? "—" : value}
                </p>
                <p className="truncate text-xs font-semibold text-slate-700">{label}</p>
              </div>
            </button>
          );
        })}
      </div>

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
            aria-label={cCopy.statusFilterLabel || t.dashboard.statusLabel}
            value={query.status}
            onChange={(e) => {
              const status = e.target.value;
              setQuery((q) => ({ ...q, page: 1, status }));
            }}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{cCopy.allStatuses || t.dashboard.allStatuses}</option>
            <option value="PENDING">{cCopy.statusPending}</option>
            <option value="REPLIED">{cCopy.statusReplied}</option>
          </select>

          <select
            aria-label={cCopy.subjectFilterLabel || cCopy.headers.subject}
            value={query.subject}
            onChange={(e) => {
              const subject = e.target.value;
              setQuery((q) => ({ ...q, page: 1, subject }));
            }}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto sm:max-w-[210px]"
          >
            <option value="ALL">{cCopy.allSubjects || "All Subjects"}</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          <select
            aria-label={cCopy.sortLabel || "Sort enquiries"}
            value={query.sort}
            onChange={(e) => {
              const sort = e.target.value;
              setQuery((q) => ({ ...q, page: 1, sort }));
            }}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            {SORT_OPTION_KEYS.map((key) => (
              <option key={key} value={key}>
                {cCopy.sortOptions?.[key] || key}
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
            message={t.dashboard.emptyContacts}
            actionLabel={ap.clearBtn}
            onAction={handleResetFilters}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full min-w-[840px] border-collapse text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-[#EEF4FF] text-[11px] font-bold uppercase tracking-wide text-[#1F2A6B]">
                <tr>
                  <th className="w-12 px-3.5 py-3">#</th>
                  <th className="px-3.5 py-3">{cCopy.headers.ref}</th>
                  <th className="px-3.5 py-3">{cCopy.headers.sender}</th>
                  <th className="px-3.5 py-3">{cCopy.headers.subject}</th>
                  <th className="px-3.5 py-3">{cCopy.headers.message}</th>
                  <th className="px-3.5 py-3">{cCopy.headers.status}</th>
                  <th className="px-3.5 py-3 text-right">{cCopy.headers.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((c, idx) => {
                  const rowNum = (pagination.page - 1) * pagination.limit + idx + 1;
                  const isReplied = Number(c.reply_count || 0) > 0;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/75">
                      <td className="px-3.5 py-3 text-xs font-semibold text-slate-500">{rowNum}</td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <p className="font-mono text-xs font-bold text-[#1F2A6B]">
                          {c.reference_code || `#${c.id}`}
                        </p>
                        <p className="text-[11px] text-slate-500">{formatDateTime(c.created_at)}</p>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-bold text-slate-900">{c.full_name}</p>
                          {c.user_role && <StatusBadge value={c.user_role} />}
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                          <Mail className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                          <span>{c.email}</span>
                        </p>
                        {c.mobile && (
                          <p className="flex items-center gap-1 text-[11px] text-slate-500">
                            <Phone className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                            <span>{c.mobile}</span>
                          </p>
                        )}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-slate-800">{c.subject}</td>
                      <td className="max-w-xs truncate px-3.5 py-3 text-xs text-slate-600">
                        {c.message}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <StatusBadge
                          value={isReplied ? "REPLIED" : "PENDING"}
                          label={
                            isReplied
                              ? Number(c.reply_count) > 1
                                ? `${cCopy.statusReplied} (${c.reply_count})`
                                : cCopy.statusReplied
                              : cCopy.statusPending
                          }
                          showDot
                        />
                        {isReplied && c.last_replied_at && (
                          <p className="mt-1 text-[10px] text-slate-500">
                            {formatDateTime(c.last_replied_at)}
                          </p>
                        )}
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedId(c.id)}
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

      <AdminDrawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={cCopy.detailTitle}
      >
        {detailQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : detailQuery.isError ? (
          <ErrorBanner message={detailQuery.error?.message || ap.loadError} />
        ) : (
          detail && (
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm font-bold text-[#1F2A6B]">
                    {detail.reference_code}
                  </p>
                  <StatusBadge
                    value={replies.length > 0 ? "REPLIED" : "PENDING"}
                    label={replies.length > 0 ? cCopy.statusReplied : cCopy.statusPending}
                    showDot
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {formatDateTime(detail.created_at)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <p className="font-bold text-slate-900">{detail.full_name}</p>
                  {detail.user_role && <StatusBadge value={detail.user_role} />}
                </div>
                <p className="mt-0.5 text-slate-600">
                  {detail.email} • {detail.mobile || "—"}
                </p>
                {detail.business_name && (
                  <p className="mt-1 text-xs font-medium text-[#1F2A6B]">
                    {detail.business_name} ({detail.district}, {detail.state})
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4 text-xs">
                <p className="font-bold text-[#1F2A6B]">
                  {cCopy.originalSubjectPrefix}: {detail.subject}
                </p>
                <p className="mt-2 leading-relaxed break-words [overflow-wrap:anywhere] text-slate-800 whitespace-pre-wrap">
                  {detail.message}
                </p>
              </div>

              <form
                onSubmit={handleReplySubmit}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#1F2A6B] sm:text-sm">
                    {cCopy.replyFormTitle}
                  </h4>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F5F7FB] px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                    <Mail className="h-3 w-3 text-[#1F2A6B]" aria-hidden />
                    {cCopy.recipientLabel}: {detail.email}
                  </span>
                </div>

                <div>
                  <Label htmlFor="contact-reply-subject" className="text-xs font-semibold">
                    {cCopy.replySubjectLabel}
                  </Label>
                  <Input
                    id="contact-reply-subject"
                    value={replySubject}
                    onChange={(e) => setReplySubject(e.target.value)}
                    placeholder={cCopy.replySubjectPlaceholder}
                    maxLength={200}
                    className="mt-1 h-9 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <Label htmlFor="contact-reply-message" className="text-xs font-semibold">
                    {cCopy.replyMessageLabel}
                  </Label>
                  <Textarea
                    id="contact-reply-message"
                    rows={4}
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder={cCopy.replyMessagePlaceholder}
                    maxLength={3000}
                    className="mt-1 text-xs sm:text-sm"
                  />
                </div>

                <Button
                  type="submit"
                  size="sm"
                  disabled={replyMutation.isPending || replyMessage.trim().length < 5}
                  className="bg-[#F28C28] text-white hover:bg-[#dc7a1a]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden />
                  {replyMutation.isPending ? cCopy.sendingReplyBtn : cCopy.sendReplyBtn}
                </Button>
              </form>

              <div className="space-y-2.5 rounded-xl border border-slate-200 p-4">
                <h4 className="text-xs font-bold text-[#1F2A6B] sm:text-sm">
                  {cCopy.replyHistoryTitle}
                </h4>
                {replies.length === 0 ? (
                  <p className="text-xs text-slate-500">{cCopy.replyEmpty}</p>
                ) : (
                  <ol className="space-y-2.5">
                    {replies.map((r) => (
                      <li
                        key={r.id}
                        className="rounded-lg border border-slate-200/80 bg-[#F5F7FB] p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#1F2A6B]">{r.subject}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              r.email_sent
                                ? "border-emerald-200 bg-emerald-50 text-[#1E9E4A]"
                                : "border-slate-200 bg-white text-slate-600"
                            }`}
                          >
                            {r.email_sent ? (
                              <CheckCircle2 className="h-3 w-3" aria-hidden />
                            ) : (
                              <Clock className="h-3 w-3" aria-hidden />
                            )}
                            {r.email_sent ? cCopy.emailSentTag : cCopy.emailSavedTag}
                          </span>
                        </div>
                        <p className="mt-1.5 leading-relaxed break-words [overflow-wrap:anywhere] text-slate-800 whitespace-pre-wrap">
                          {r.reply_message}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-500">
                          {r.sent_by_name || "Administrator"} • {formatDateTime(r.created_at)}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )
        )}
      </AdminDrawer>
    </div>
  );
}
