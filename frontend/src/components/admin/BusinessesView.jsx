import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  KeyRound,
  Mail,
  MapPin,
  MoreHorizontal,
  PauseCircle,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  formatDateTime,
  formatMonthlyTrend,
  formatShortDate,
  INDIA_STATES_AND_UTS,
} from "@/components/admin/adminFormat";
import {
  AdminDrawer,
  AdminModal,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PaginationBar,
  StatusBadge,
  TableSkeleton,
  VerifiedTick,
} from "@/components/admin/AdminUi";
import { IconField } from "@/components/common/IconField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useSite } from "@/i18n/useSite";
import { cn } from "@/lib/utils";
import {
  createAdminBusiness,
  fetchAdminBusinessDetail,
  fetchAdminBusinesses,
  resetAdminUserPassword,
  updateAdminUserStatus,
} from "@/services/admin";

const BUSINESS_TYPES = [
  "Manufacturer",
  "Importer",
  "Repairer",
  "Dealer",
  "Retail shop",
  "Wholesale trader",
  "Fuel station",
  "Jewellery / Bullion",
  "Weighbridge operator",
  "Other",
];

const createBusinessSchema = z.object({
  fullName: z.string().trim().min(3, "Owner name must be at least 3 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  businessName: z.string().trim().min(2, "Business name must be at least 2 characters").max(180),
  businessType: z.string().trim().min(2, "Select a business type").max(80),
  registrationNumber: z.string().trim().max(64).optional().default(""),
  state: z.string().trim().min(2, "Enter state").max(80),
  district: z.string().trim().min(2, "Enter district").max(80),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  address: z.string().trim().min(5, "Enter registered address").max(500),
  accountStatus: z.enum(["ACTIVE", "PENDING"]).default("ACTIVE"),
});

const INITIAL_QUERY = {
  page: 1,
  limit: 10,
  search: "",
  state: "ALL",
  district: "ALL",
  status: "ALL",
};

export function BusinessesView() {
  const { t } = useSite();
  const ap = t.adminPanel;
  const bCopy = ap.businesses;
  const uCopy = ap.users;
  const queryClient = useQueryClient();

  const [query, setQuery] = useState(INITIAL_QUERY);
  const [searchInput, setSearchInput] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [statusModal, setStatusModal] = useState(null); // { business, nextStatus }
  const [statusReason, setStatusReason] = useState("");
  const [resetBusiness, setResetBusiness] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    const trimmedSearch = searchInput.trim();
    if (trimmedSearch === query.search) return undefined;
    const timer = setTimeout(() => {
      setQuery((q) => ({ ...q, page: 1, search: trimmedSearch }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, query.search]);

  const listQuery = useQuery({
    queryKey: ["admin", "businesses", query],
    queryFn: () => fetchAdminBusinesses(query),
  });

  const detailQuery = useQuery({
    queryKey: ["admin", "business-detail", selectedId],
    queryFn: () => fetchAdminBusinessDetail(selectedId),
    enabled: Boolean(selectedId),
  });

  const {
    register,
    handleSubmit,
    reset: resetCreateForm,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createBusinessSchema),
    defaultValues: {
      fullName: "",
      email: "",
      mobile: "",
      businessName: "",
      businessType: "Manufacturer",
      registrationNumber: "",
      state: "",
      district: "",
      pincode: "",
      address: "",
      accountStatus: "ACTIVE",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values) => createAdminBusiness(values),
    onSuccess: (res) => {
      toast.success(res.message);
      setCreateOpen(false);
      resetCreateForm();
      queryClient.invalidateQueries({ queryKey: ["admin", "businesses"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ userId, status, reason }) => updateAdminUserStatus(userId, { status, reason }),
    onSuccess: (res) => {
      toast.success(res.message);
      setStatusModal(null);
      setStatusReason("");
      queryClient.invalidateQueries({ queryKey: ["admin", "businesses"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
      if (selectedId) {
        queryClient.invalidateQueries({ queryKey: ["admin", "business-detail", selectedId] });
      }
    },
    onError: (err) => toast.error(err.message),
  });

  const resetMutation = useMutation({
    mutationFn: (userId) => resetAdminUserPassword(userId),
    onSuccess: (res) => {
      toast.success(res.message);
      setResetBusiness(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const handleResetFilters = () => {
    setSearchInput("");
    setQuery(INITIAL_QUERY);
  };

  const items = listQuery.data?.items || [];
  const states = listQuery.data?.states || [];
  const districts = listQuery.data?.districts || [];
  const summary = listQuery.data?.summary || {};
  const pagination = listQuery.data?.pagination || {
    page: query.page,
    limit: query.limit,
    total: 0,
    totalPages: 1,
  };

  const kpiCards = [
    {
      statusKey: "ALL",
      label: bCopy.cards.total,
      value: summary.total ?? 0,
      trend: formatMonthlyTrend(summary.thisMonth, summary.lastMonth, bCopy.thisMonthLabel),
      icon: Building2,
      cardBg: "bg-[#EAF2FF]/80 border-[#C7DCFF]",
      iconCls: "bg-white text-[#1F4BB8]",
    },
    {
      statusKey: "ACTIVE",
      label: bCopy.cards.active,
      value: summary.active ?? 0,
      trend: formatMonthlyTrend(summary.activeThisMonth, 0, bCopy.thisMonthLabel),
      icon: ShieldCheck,
      cardBg: "bg-[#EAF9EF]/80 border-[#BCECCB]",
      iconCls: "bg-white text-[#1E9E4A]",
    },
    {
      statusKey: "PENDING",
      label: bCopy.cards.pending,
      value: summary.pending ?? 0,
      trend: formatMonthlyTrend(summary.pendingThisMonth, 0, bCopy.thisMonthLabel),
      icon: Clock,
      cardBg: "bg-[#FFF3E4]/85 border-[#FDE0B8]",
      iconCls: "bg-white text-[#F28C28]",
    },
    {
      statusKey: "SUSPENDED",
      label: bCopy.cards.suspended,
      value: summary.suspended ?? 0,
      trend: formatMonthlyTrend(summary.suspendedThisMonth, 0, bCopy.thisMonthLabel),
      icon: PauseCircle,
      cardBg: "bg-[#FFF1F2]/85 border-[#FECDD3]",
      iconCls: "bg-white text-[#E11D48]",
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Building2}
        title={bCopy.title}
        subtitle={bCopy.subtitle}
        actions={
          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="bg-[#F28C28] text-white shadow-2xs hover:bg-[#d97719]"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {bCopy.addBusinessBtn}
          </Button>
        }
      />

      {/* 4 Summary Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map(({ statusKey, label, value, trend, icon: Icon, cardBg, iconCls }) => {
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
                "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition hover:shadow-sm",
                cardBg,
                isSelected && statusKey !== "ALL" && "ring-2 ring-[#1F2A6B]",
              )}
            >
              <div className="flex min-w-0 items-center gap-3.5">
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
                  <p
                    className={cn(
                      "mt-0.5 text-[11px] font-semibold",
                      statusKey === "SUSPENDED" && summary.suspended > 0
                        ? "text-rose-600"
                        : trend.tone === "up"
                          ? "text-[#1E9E4A]"
                          : trend.tone === "down"
                            ? "text-rose-600"
                            : "text-slate-500",
                    )}
                  >
                    {trend.text}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
            </button>
          );
        })}
      </div>

      {/* Main White Card: Filters + Table + Pagination */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <div className="relative w-full min-w-0 sm:min-w-[230px] sm:flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={bCopy.searchPlaceholder}
              aria-label={bCopy.searchPlaceholder}
              className="h-9 pr-8 pl-9 text-xs sm:text-sm"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setQuery((q) => ({ ...q, page: 1, search: "" }));
                }}
                aria-label={ap.clearBtn}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>

          <select
            aria-label={bCopy.headers.state}
            value={query.state}
            onChange={(e) =>
              setQuery((q) => ({ ...q, page: 1, state: e.target.value, district: "ALL" }))
            }
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{bCopy.allStates}</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label={bCopy.headers.district}
            value={query.district}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, district: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{bCopy.allDistricts}</option>
            {districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>

          <select
            aria-label={bCopy.headers.status}
            value={query.status}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, status: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{bCopy.allStatuses}</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleResetFilters}
            className="h-9 gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            {bCopy.resetFiltersBtn}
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
            message={bCopy.emptyText}
            actionLabel={ap.clearBtn}
            onAction={handleResetFilters}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full min-w-[980px] border-collapse text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-[#EEF4FF] text-[11px] font-bold tracking-wide text-[#1F2A6B]">
                <tr>
                  <th className="w-12 px-3.5 py-3">{bCopy.headers.num}</th>
                  <th className="px-3.5 py-3">{bCopy.headers.business}</th>
                  <th className="px-3.5 py-3">{bCopy.headers.licenceNo}</th>
                  <th className="px-3.5 py-3">{bCopy.headers.state}</th>
                  <th className="px-3.5 py-3">{bCopy.headers.district}</th>
                  <th className="px-3.5 py-3">{bCopy.headers.contactDetails}</th>
                  <th className="px-3.5 py-3">{bCopy.headers.status}</th>
                  <th className="px-3.5 py-3">{bCopy.headers.registeredOn}</th>
                  <th className="px-3.5 py-3 text-right">{bCopy.headers.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((b, idx) => {
                  const rowNum = (pagination.page - 1) * pagination.limit + idx + 1;
                  const nextStatus = b.ownerStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
                  const approvePending = b.ownerStatus === "PENDING";

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/75">
                      <td className="px-3.5 py-3 text-xs font-semibold text-slate-500">{rowNum}</td>
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EAF2FF] text-[#1F4BB8]"
                            aria-hidden
                          >
                            <Building2 className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">{b.businessName}</p>
                            <p className="truncate text-[11px] text-slate-500">{b.businessType}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs text-slate-700">
                        {b.registrationNumber || "—"}
                      </td>
                      <td className="px-3.5 py-3 text-xs font-medium text-slate-800">{b.state}</td>
                      <td className="px-3.5 py-3 text-xs text-slate-700">{b.district}</td>
                      <td className="px-3.5 py-3 text-xs text-slate-700">
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                          <span className="truncate">{b.ownerEmail}</span>
                          {b.ownerVerified && (
                            <VerifiedTick
                              title={ap.profile?.verifiedUser || "Verified User"}
                              size="sm"
                            />
                          )}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Phone className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                          <span>{b.ownerMobile || "—"}</span>
                        </p>
                      </td>
                      <td className="px-3.5 py-3">
                        <StatusBadge value={b.ownerStatus} showDot />
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs text-slate-600">
                        {formatShortDate(b.createdAt)}
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedId(b.id)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden />
                            {ap.viewBtn}
                          </Button>

                          <Popover
                            open={openMenuId === b.id}
                            onOpenChange={(isOpen) => setOpenMenuId(isOpen ? b.id : null)}
                          >
                            <PopoverTrigger asChild>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                aria-label={`More actions for ${b.businessName}`}
                                className="px-2"
                              >
                                <MoreHorizontal className="h-4 w-4" aria-hidden />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-52 p-1.5 text-xs">
                              {approvePending ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setStatusReason("");
                                    setStatusModal({ business: b, nextStatus: "ACTIVE" });
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#1E9E4A] hover:bg-emerald-50"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                                  <span>{uCopy.activateBtn}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setStatusReason("");
                                    setStatusModal({ business: b, nextStatus });
                                  }}
                                  className={cn(
                                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium transition",
                                    nextStatus === "SUSPENDED"
                                      ? "text-rose-700 hover:bg-rose-50"
                                      : "text-[#1E9E4A] hover:bg-emerald-50",
                                  )}
                                >
                                  {nextStatus === "SUSPENDED" ? (
                                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
                                  ) : (
                                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                                  )}
                                  <span>
                                    {nextStatus === "SUSPENDED"
                                      ? uCopy.suspendBtn
                                      : uCopy.activateBtn}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setResetBusiness(b);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-[#1F2A6B] hover:bg-slate-100"
                              >
                                <KeyRound className="h-3.5 w-3.5" aria-hidden />
                                <span>{uCopy.resetPwdBtn}</span>
                              </button>
                            </PopoverContent>
                          </Popover>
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
      </div>

      {/* Business Detail Drawer */}
      <AdminDrawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={bCopy.detailTitle}
      >
        {detailQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : detailQuery.isError ? (
          <ErrorBanner message={detailQuery.error?.message || ap.loadError} />
        ) : (
          detailQuery.data?.business && (
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#1F2A6B]">
                    {detailQuery.data.business.businessName}
                  </h3>
                  <StatusBadge value={detailQuery.data.business.owner.accountStatus} showDot />
                </div>
                <p className="mt-1 text-slate-600">
                  {detailQuery.data.business.businessType} •{" "}
                  {detailQuery.data.business.registrationNumber || "—"}
                </p>
                <p className="mt-2 text-slate-700">{detailQuery.data.business.address}</p>
                <p className="mt-1 font-medium text-slate-800">
                  {detailQuery.data.business.district}, {detailQuery.data.business.state} -{" "}
                  {detailQuery.data.business.pincode}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 text-xs">
                <h4 className="mb-2 font-bold text-[#1F2A6B]">Owner & Activity</h4>
                <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Owner</dt>
                    <dd className="font-semibold break-words">
                      {detailQuery.data.business.owner.fullName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Status</dt>
                    <dd>
                      <StatusBadge value={detailQuery.data.business.owner.accountStatus} showDot />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="break-all">{detailQuery.data.business.owner.email}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Mobile</dt>
                    <dd>{detailQuery.data.business.owner.mobile}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Submitted Grievances</dt>
                    <dd className="font-bold">
                      {detailQuery.data.business.activitySummary.grievancesCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Contact Messages</dt>
                    <dd className="font-bold">
                      {detailQuery.data.business.activitySummary.contactMessagesCount}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Registered At</dt>
                    <dd>{formatDateTime(detailQuery.data.business.createdAt)}</dd>
                  </div>
                </dl>
              </div>
            </div>
          )
        )}
      </AdminDrawer>

      {/* Register Business Entity Modal */}
      <AdminModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={bCopy.createModalTitle}
        subtitle={bCopy.createModalSubtitle}
        icon={Building2}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit((vals) => createMutation.mutate(vals))} className="space-y-4">
          <datalist id="ms-biz-states">
            {INDIA_STATES_AND_UTS.map((st) => (
              <option key={st} value={st} />
            ))}
          </datalist>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[#EAF2FF] text-[#1F4BB8]">
                <User className="h-3.5 w-3.5" aria-hidden />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {bCopy.sections?.owner || "Authorized Owner Details"}
              </h3>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <IconField
                id="biz-fullName"
                label={bCopy.fields.fullName}
                icon={User}
                required
                placeholder="e.g. Neha Kulkarni"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.fullName?.message}
                {...register("fullName")}
              />
              <IconField
                id="biz-email"
                label={bCopy.fields.email}
                icon={Mail}
                type="email"
                required
                placeholder="owner@business.in"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.email?.message}
                {...register("email")}
              />
              <IconField
                id="biz-mobile"
                label={bCopy.fields.mobile}
                icon={Phone}
                required
                maxLength={10}
                placeholder="10-digit Indian mobile"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.mobile?.message}
                {...register("mobile")}
              />
              <div className="space-y-1">
                <Label
                  htmlFor="biz-accountStatus"
                  className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
                >
                  {bCopy.fields.accountStatus}
                </Label>
                <select
                  id="biz-accountStatus"
                  {...register("accountStatus")}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:text-sm"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="PENDING">Pending Verification</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[#FFF3E4] text-[#F28C28]">
                <Building2 className="h-3.5 w-3.5" aria-hidden />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {bCopy.sections?.entity || "Business Registration & Jurisdiction"}
              </h3>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <IconField
                id="biz-name"
                label={bCopy.fields.businessName}
                icon={Building2}
                required
                placeholder="e.g. Precision Scales Co."
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.businessName?.message}
                {...register("businessName")}
              />
              <div className="space-y-1">
                <Label
                  htmlFor="biz-type"
                  className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
                >
                  {bCopy.fields.businessType} <span className="text-destructive">*</span>
                </Label>
                <select
                  id="biz-type"
                  {...register("businessType")}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:text-sm"
                >
                  {BUSINESS_TYPES.map((bt) => (
                    <option key={bt} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
              </div>
              <IconField
                id="biz-reg"
                label={bCopy.fields.registrationNumber}
                icon={FileText}
                placeholder="LM-2026-01457"
                inputClassName="h-9 2xl:h-9 border-slate-300 font-mono uppercase"
                {...register("registrationNumber")}
              />
              <IconField
                id="biz-pin"
                label={bCopy.fields.pincode}
                icon={MapPin}
                required
                maxLength={6}
                placeholder="110001"
                inputClassName="h-9 2xl:h-9 border-slate-300 font-mono"
                error={errors.pincode?.message}
                {...register("pincode")}
              />
              <IconField
                id="biz-state"
                label={bCopy.fields.state}
                icon={MapPin}
                required
                list="ms-biz-states"
                placeholder="Select or type State / UT"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.state?.message}
                {...register("state")}
              />
              <IconField
                id="biz-district"
                label={bCopy.fields.district}
                icon={MapPin}
                required
                placeholder="e.g. Pune"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.district?.message}
                {...register("district")}
              />
              <div className="space-y-1 sm:col-span-2">
                <Label
                  htmlFor="biz-address"
                  className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
                >
                  {bCopy.fields.address} <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="biz-address"
                  rows={2}
                  placeholder="Enter complete registered industrial or shop address"
                  {...register("address")}
                />
                {errors.address && (
                  <p className="text-xs text-rose-600">{errors.address.message}</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-3">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              {ap.cancelBtn}
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="gap-1.5 bg-[#F28C28] text-white shadow-xs hover:bg-[#dc7a1a]"
            >
              <Plus className="h-4 w-4" aria-hidden />
              {ap.createBtn}
            </Button>
          </div>
        </form>
      </AdminModal>

      {/* Owner Account Status Update Modal */}
      <AdminModal
        open={Boolean(statusModal)}
        onClose={() => setStatusModal(null)}
        title={uCopy.confirmStatusTitle}
        icon={statusModal?.nextStatus === "SUSPENDED" ? ShieldAlert : ShieldCheck}
      >
        {statusModal && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              statusMutation.mutate({
                userId: statusModal.business.userId,
                status: statusModal.nextStatus,
                reason: statusReason.trim(),
              });
            }}
            className="space-y-3 text-xs sm:text-sm"
          >
            <p className="text-slate-700">
              {statusModal.business.businessName} ({statusModal.business.ownerEmail}) &rarr;{" "}
              <StatusBadge value={statusModal.nextStatus} showDot />
            </p>
            <div className="space-y-1">
              <Label htmlFor="biz-status-reason">{uCopy.reasonLabel}</Label>
              <Textarea
                id="biz-status-reason"
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder={uCopy.reasonPlaceholder}
                required
                minLength={3}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setStatusModal(null)}>
                {ap.cancelBtn}
              </Button>
              <Button
                type="submit"
                disabled={statusMutation.isPending || statusReason.trim().length < 3}
                className={
                  statusModal.nextStatus === "SUSPENDED"
                    ? "bg-rose-600 text-white hover:bg-rose-700"
                    : "bg-[#1E9E4A] text-white hover:bg-[#18803c]"
                }
              >
                {statusModal.nextStatus === "SUSPENDED" ? uCopy.suspendBtn : uCopy.activateBtn}
              </Button>
            </div>
          </form>
        )}
      </AdminModal>

      {/* Reset Business Owner Password Modal */}
      <AdminModal
        open={Boolean(resetBusiness)}
        onClose={() => setResetBusiness(null)}
        title={uCopy.confirmResetTitle}
        icon={KeyRound}
      >
        {resetBusiness && (
          <div className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-700">{uCopy.confirmResetDesc}</p>
            <p className="rounded-lg bg-slate-50 p-3 font-semibold text-[#1F2A6B]">
              {resetBusiness.businessName} ({resetBusiness.ownerEmail})
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setResetBusiness(null)}>
                {ap.cancelBtn}
              </Button>
              <Button
                type="button"
                disabled={resetMutation.isPending}
                onClick={() => resetMutation.mutate(resetBusiness.userId)}
                className="bg-[#F28C28] text-white hover:bg-[#d97719]"
              >
                {uCopy.resetPwdBtn}
              </Button>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
