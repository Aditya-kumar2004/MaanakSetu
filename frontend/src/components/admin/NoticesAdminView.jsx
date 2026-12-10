import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Edit3,
  EyeOff,
  FileText,
  Megaphone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { formatDateTime } from "@/components/admin/adminFormat";
import {
  AdminModal,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PaginationBar,
  StatusBadge,
  TableSkeleton,
} from "@/components/admin/AdminUi";
import { IconField } from "@/components/common/IconField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSite } from "@/i18n/useSite";
import {
  createAdminNotice,
  deleteAdminNotice,
  fetchAdminNotices,
  updateAdminNotice,
} from "@/services/admin";

const CATEGORIES = [
  "Circulars & Orders",
  "Verification Drives",
  "GATC Empanelment",
  "Public Advisories",
];

const noticeFormSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(250),
  category: z.enum(CATEGORIES),
  body: z.string().trim().min(10, "Notice content must be at least 10 characters").max(5000),
  isPublished: z.boolean().default(false),
});

export function NoticesAdminView() {
  const { t } = useSite();
  const ap = t.adminPanel;
  const nCopy = ap.notices;
  const queryClient = useQueryClient();

  const [query, setQuery] = useState({
    page: 1,
    limit: 20,
    search: "",
    category: "ALL",
    published: "ALL",
  });
  const [searchInput, setSearchInput] = useState("");
  const [modalMode, setModalMode] = useState(null); // null | { type: 'create' | 'edit', notice }
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === query.search) return undefined;
    const timer = setTimeout(() => {
      setQuery((q) => ({ ...q, page: 1, search: trimmed }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, query.search]);

  const listQuery = useQuery({
    queryKey: ["admin", "notices", query],
    queryFn: () => fetchAdminNotices(query),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(noticeFormSchema),
    defaultValues: {
      title: "",
      category: "Circulars & Orders",
      body: "",
      isPublished: false,
    },
  });

  const openCreate = () => {
    reset({ title: "", category: "Circulars & Orders", body: "", isPublished: true });
    setModalMode({ type: "create" });
  };

  const openEdit = (notice) => {
    reset({
      title: notice.title,
      category: CATEGORIES.includes(notice.category) ? notice.category : "Circulars & Orders",
      body: notice.body,
      isPublished: Boolean(notice.isPublished),
    });
    setModalMode({ type: "edit", notice });
  };

  const saveMutation = useMutation({
    mutationFn: (vals) =>
      modalMode?.type === "edit"
        ? updateAdminNotice(modalMode.notice.id, vals)
        : createAdminNotice(vals),
    onSuccess: (res) => {
      toast.success(res.message);
      setModalMode(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "notices"] });
      queryClient.invalidateQueries({ queryKey: ["public-notices"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }) => updateAdminNotice(id, { isPublished }),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["admin", "notices"] });
      queryClient.invalidateQueries({ queryKey: ["public-notices"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminNotice(id),
    onSuccess: (res) => {
      toast.success(res.message);
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "notices"] });
      queryClient.invalidateQueries({ queryKey: ["public-notices"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const items = listQuery.data?.items || [];
  const pagination = listQuery.data?.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Megaphone}
        title={nCopy.title}
        subtitle={nCopy.subtitle}
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="bg-[#F28C28] text-white shadow-2xs hover:bg-[#d97719]"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {nCopy.addBtn}
          </Button>
        }
      />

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
              placeholder={t.noticesPage.searchPlaceholder}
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
            aria-label="Notice category"
            value={query.category}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, category: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{nCopy.allCategories}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Published status"
            value={query.published}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, published: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{nCopy.allPublishStates}</option>
            <option value="true">{nCopy.publishedOnly}</option>
            <option value="false">{nCopy.draftOnly}</option>
          </select>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setSearchInput("");
              setQuery({ page: 1, limit: 20, search: "", category: "ALL", published: "ALL" });
            }}
            className="h-9 gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            {ap.clearBtn}
          </Button>
        </div>

        {listQuery.isLoading ? (
          <TableSkeleton rows={5} />
        ) : listQuery.isError ? (
          <ErrorBanner
            message={listQuery.error?.message || ap.loadError}
            onRetry={() => listQuery.refetch()}
            retryLabel={ap.retryBtn}
          />
        ) : (
          <>
            {items.length === 0 ? (
              <EmptyState
                message={nCopy.emptyText}
                actionLabel={nCopy.addBtn}
                onAction={openCreate}
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full min-w-[820px] border-collapse text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 bg-[#EEF4FF] text-[11px] font-bold uppercase tracking-wide text-[#1F2A6B]">
                    <tr>
                      <th className="w-12 px-3.5 py-3">#</th>
                      <th className="px-3.5 py-3">Notice</th>
                      <th className="px-3.5 py-3">Category</th>
                      <th className="px-3.5 py-3">Status</th>
                      <th className="px-3.5 py-3">Published / Updated</th>
                      <th className="px-3.5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((n, idx) => {
                      const rowNum = (pagination.page - 1) * pagination.limit + idx + 1;
                      return (
                        <tr key={n.id} className="hover:bg-slate-50/75">
                          <td className="px-3.5 py-3 text-xs font-semibold text-slate-500">
                            {rowNum}
                          </td>
                          <td className="max-w-md px-3.5 py-3">
                            <p className="font-bold text-slate-900">{n.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.body}</p>
                          </td>
                          <td className="px-3.5 py-3 text-xs font-medium text-slate-700">
                            {n.category}
                          </td>
                          <td className="px-3.5 py-3">
                            <StatusBadge
                              value={n.isPublished ? "PUBLISHED" : "DRAFT"}
                              label={n.isPublished ? nCopy.publishedOnly : nCopy.draftOnly}
                              showDot
                            />
                          </td>
                          <td className="px-3.5 py-3 whitespace-nowrap text-xs text-slate-500">
                            {formatDateTime(n.publishedAt || n.updatedAt)}
                          </td>
                          <td className="px-3.5 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={togglePublishMutation.isPending}
                                onClick={() =>
                                  togglePublishMutation.mutate({
                                    id: n.id,
                                    isPublished: !n.isPublished,
                                  })
                                }
                              >
                                {n.isPublished ? (
                                  <EyeOff className="h-3.5 w-3.5" aria-hidden />
                                ) : (
                                  <CheckCircle2
                                    className="h-3.5 w-3.5 text-[#1E9E4A]"
                                    aria-hidden
                                  />
                                )}
                                {n.isPublished ? nCopy.unpublishBtn : nCopy.publishBtn}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openEdit(n)}
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden />
                                {ap.editBtn}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setDeleteTarget(n)}
                                aria-label={ap.deleteBtn}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden />
                              </Button>
                            </div>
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
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <AdminModal
        open={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={modalMode?.type === "edit" ? nCopy.editTitle : nCopy.createTitle}
        subtitle={nCopy.modalSubtitle}
        icon={Megaphone}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit((vals) => saveMutation.mutate(vals))} className="space-y-4">
          <section className="space-y-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <FileText className="h-4 w-4 text-[#1F2A6B]" aria-hidden />
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {nCopy.sections.details}
              </h4>
            </div>
            <IconField
              id="notice-title"
              label={nCopy.fields.title}
              icon={FileText}
              required
              placeholder="e.g. Revised Stamping Schedule for Weighbridges Q4 2026"
              inputClassName="h-9 2xl:h-9 border-slate-300"
              error={errors.title?.message}
              {...register("title")}
            />
            <div className="space-y-1">
              <Label
                htmlFor="notice-cat"
                className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
              >
                {nCopy.fields.category} <span className="text-destructive">*</span>
              </Label>
              <select
                id="notice-cat"
                {...register("category")}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label
                htmlFor="notice-body"
                className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
              >
                {nCopy.fields.body} <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="notice-body"
                rows={4}
                placeholder="Write the complete official notification summary for citizens and regulated businesses..."
                className="rounded-lg border-slate-300 bg-white text-xs sm:text-sm"
                {...register("body")}
              />
              {errors.body && <p className="text-xs text-rose-600">{errors.body.message}</p>}
            </div>
          </section>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#C7DCFF] bg-[#EAF2FF]/45 p-3.5 text-xs font-semibold text-[#1F2A6B] sm:text-sm">
            <input
              type="checkbox"
              {...register("isPublished")}
              className="h-4 w-4 rounded accent-[#1F2A6B]"
            />
            <div>
              <span className="block">{nCopy.sections.publishing}</span>
              <span className="block text-[11px] font-medium text-slate-600">
                {nCopy.fields.isPublished}
              </span>
            </div>
          </label>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalMode(null)}
              className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              {ap.cancelBtn}
            </Button>
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="gap-1.5 bg-[#F28C28] font-semibold text-white shadow-2xs hover:bg-[#d97719]"
            >
              <Megaphone className="h-4 w-4" aria-hidden />
              {ap.saveBtn}
            </Button>
          </div>
        </form>
      </AdminModal>

      {/* Delete Confirmation */}
      <AdminModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={nCopy.confirmDeleteTitle}
        icon={Trash2}
      >
        {deleteTarget && (
          <div className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-700">{nCopy.confirmDeleteDesc}</p>
            <p className="rounded-lg bg-slate-50 p-3 font-semibold text-[#1F2A6B]">
              {deleteTarget.title}
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
                {ap.cancelBtn}
              </Button>
              <Button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="bg-rose-600 text-white hover:bg-rose-700"
              >
                {ap.deleteBtn}
              </Button>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
