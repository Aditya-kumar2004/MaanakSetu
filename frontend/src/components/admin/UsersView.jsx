import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Briefcase,
  Building2,
  Eye,
  FlaskConical,
  IdCard,
  KeyRound,
  Mail,
  MapPin,
  MoreHorizontal,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
  Users,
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
  UserAvatar,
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
  createAdminUser,
  fetchAdminTestCentres,
  fetchAdminUserDetail,
  fetchAdminUsers,
  resetAdminUserPassword,
  updateAdminUserStatus,
} from "@/services/admin";

const createStaffSchema = z.object({
  fullName: z.string().trim().min(3, "Full name must be at least 3 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  role: z.enum(["OFFICER", "GATC", "CONTROLLER", "ADMIN"]),
  employeeId: z
    .string()
    .trim()
    .min(3, "Employee ID must be at least 3 characters")
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, "Use letters, digits, '-' or '_' only"),
  designation: z.string().trim().min(2, "Enter designation").max(120),
  department: z.string().trim().min(2, "Enter department").max(120),
  state: z.string().trim().min(2, "Enter state").max(80),
  district: z.string().trim().min(2, "Enter district").max(80),
  testCentreId: z.string().optional().default(""),
});

const ROLE_CARD_META = [
  {
    key: "BUSINESS",
    icon: Users,
    cardBg: "bg-[#EAF2FF]/80 border-[#C7DCFF]",
    iconCls: "bg-white text-[#1F4BB8]",
  },
  {
    key: "OFFICER",
    icon: UserCheck,
    cardBg: "bg-[#FFF3E4]/85 border-[#FDE0B8]",
    iconCls: "bg-white text-[#F28C28]",
  },
  {
    key: "GATC",
    icon: FlaskConical,
    cardBg: "bg-[#F3EDFF]/80 border-[#DFD2FF]",
    iconCls: "bg-white text-[#7C3AED]",
  },
  {
    key: "ADMIN",
    icon: ShieldCheck,
    cardBg: "bg-[#EAF9EF]/80 border-[#BCECCB]",
    iconCls: "bg-white text-[#1E9E4A]",
  },
  {
    key: "CONTROLLER",
    icon: Award,
    cardBg: "bg-[#EAF2FF]/80 border-[#C7DCFF]",
    iconCls: "bg-white text-[#1F4BB8]",
  },
];

const AVATAR_TONES = {
  BUSINESS: "bg-emerald-100 text-[#1E9E4A]",
  OFFICER: "bg-blue-100 text-[#1F4BB8]",
  GATC: "bg-purple-100 text-[#7C3AED]",
  CONTROLLER: "bg-amber-100 text-[#D97706]",
  ADMIN: "bg-rose-100 text-rose-700",
};

const INITIAL_QUERY = {
  page: 1,
  limit: 10,
  search: "",
  role: "ALL",
  status: "ALL",
  district: "ALL",
};

export function UsersView({ currentUserId }) {
  const { t } = useSite();
  const ap = t.adminPanel;
  const uCopy = ap.users;
  const queryClient = useQueryClient();

  const [query, setQuery] = useState(INITIAL_QUERY);
  const [searchInput, setSearchInput] = useState("");
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [statusModal, setStatusModal] = useState(null);
  const [statusReason, setStatusReason] = useState("");
  const [resetModalUser, setResetModalUser] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === query.search) return undefined;
    const timer = setTimeout(() => {
      setQuery((q) => ({ ...q, page: 1, search: trimmed }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, query.search]);

  const usersQuery = useQuery({
    queryKey: ["admin", "users", query],
    queryFn: () => fetchAdminUsers(query),
  });

  const detailQuery = useQuery({
    queryKey: ["admin", "user-detail", selectedUserId],
    queryFn: () => fetchAdminUserDetail(selectedUserId),
    enabled: Boolean(selectedUserId),
  });

  const testCentresQuery = useQuery({
    queryKey: ["admin", "test-centres", { page: 1, limit: 100 }],
    queryFn: () => fetchAdminTestCentres({ page: 1, limit: 100, status: "ACTIVE" }),
    enabled: createOpen,
  });

  const {
    register,
    handleSubmit,
    reset: resetCreateForm,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createStaffSchema),
    defaultValues: {
      fullName: "",
      email: "",
      mobile: "",
      role: "OFFICER",
      employeeId: "",
      designation: "",
      department: "Legal Metrology Department",
      state: "",
      district: "",
      testCentreId: "",
    },
  });

  const selectedRoleForCreate = watch("role");

  const createMutation = useMutation({
    mutationFn: (values) =>
      createAdminUser({
        ...values,
        testCentreId: values.testCentreId ? Number(values.testCentreId) : null,
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      setCreateOpen(false);
      resetCreateForm();
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status, reason }) => updateAdminUserStatus(id, { status, reason }),
    onSuccess: (res) => {
      toast.success(res.message);
      setStatusModal(null);
      setStatusReason("");
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "businesses"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
      if (selectedUserId) {
        queryClient.invalidateQueries({ queryKey: ["admin", "user-detail", selectedUserId] });
      }
    },
    onError: (err) => toast.error(err.message),
  });

  const resetMutation = useMutation({
    mutationFn: (id) => resetAdminUserPassword(id),
    onSuccess: (res) => {
      toast.success(res.message);
      setResetModalUser(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const handleResetFilters = () => {
    setSearchInput("");
    setQuery(INITIAL_QUERY);
  };

  const items = usersQuery.data?.items || [];
  const districts = usersQuery.data?.districts || [];
  const roleSummary = usersQuery.data?.summary?.roles || {};
  const pagination = usersQuery.data?.pagination || {
    page: query.page,
    limit: query.limit,
    total: 0,
    totalPages: 1,
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Users}
        title={uCopy.title}
        subtitle={uCopy.subtitle}
        actions={
          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="bg-[#F28C28] text-white shadow-2xs hover:bg-[#d97719]"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {uCopy.createStaffBtn}
          </Button>
        }
      />

      {/* 5 Role Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROLE_CARD_META.map(({ key, icon: Icon, cardBg, iconCls }) => {
          const stats = roleSummary[key] || { total: 0, thisMonth: 0, lastMonth: 0 };
          const trend = formatMonthlyTrend(stats.thisMonth, stats.lastMonth, uCopy.thisMonthLabel);
          const isSelected = query.role === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() =>
                setQuery((q) => ({ ...q, page: 1, role: q.role === key ? "ALL" : key }))
              }
              className={cn(
                "flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left transition hover:shadow-sm",
                cardBg,
                isSelected && "ring-2 ring-[#1F2A6B]",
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
                  {usersQuery.isLoading ? "—" : stats.total}
                </p>
                <p className="truncate text-xs font-semibold text-slate-700">
                  {uCopy.cards?.[key] || key}
                </p>
                <p
                  className={cn(
                    "mt-0.5 text-[11px] font-semibold",
                    trend.tone === "up"
                      ? "text-[#1E9E4A]"
                      : trend.tone === "down"
                        ? "text-rose-600"
                        : "text-slate-500",
                  )}
                >
                  {trend.text}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main White Card: Filters + Table + Numbered Pagination */}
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
              placeholder={uCopy.searchPlaceholder}
              aria-label={uCopy.searchPlaceholder}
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
            aria-label={uCopy.headers.role}
            value={query.role}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, role: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{uCopy.allRoles}</option>
            <option value="BUSINESS">Business</option>
            <option value="OFFICER">Officer (LMO)</option>
            <option value="GATC">GATC</option>
            <option value="CONTROLLER">Controller</option>
            <option value="ADMIN">Admin</option>
          </select>

          <select
            aria-label={uCopy.headers.status}
            value={query.status}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, status: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{uCopy.allStatuses}</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <select
            aria-label={uCopy.allDistricts}
            value={query.district}
            onChange={(e) => setQuery((q) => ({ ...q, page: 1, district: e.target.value }))}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
          >
            <option value="ALL">{uCopy.allDistricts}</option>
            {districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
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
            {uCopy.resetFiltersBtn}
          </Button>
        </div>

        {usersQuery.isLoading ? (
          <TableSkeleton rows={6} />
        ) : usersQuery.isError ? (
          <ErrorBanner
            message={usersQuery.error?.message || ap.loadError}
            onRetry={() => usersQuery.refetch()}
            retryLabel={ap.retryBtn}
          />
        ) : items.length === 0 ? (
          <EmptyState
            message={uCopy.emptyText}
            actionLabel={ap.clearBtn}
            onAction={handleResetFilters}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full min-w-[960px] border-collapse text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-[#EEF4FF] text-[11px] font-bold tracking-wide text-[#1F2A6B]">
                <tr>
                  <th className="w-12 px-3.5 py-3">{uCopy.headers.num}</th>
                  <th className="px-3.5 py-3">{uCopy.headers.user}</th>
                  <th className="px-3.5 py-3">{uCopy.headers.emailMobile}</th>
                  <th className="px-3.5 py-3">{uCopy.headers.role}</th>
                  <th className="px-3.5 py-3">{uCopy.headers.employeeId}</th>
                  <th className="px-3.5 py-3">{uCopy.headers.status}</th>
                  <th className="px-3.5 py-3">{uCopy.headers.lastLogin}</th>
                  <th className="px-3.5 py-3">{uCopy.headers.createdOn}</th>
                  <th className="px-3.5 py-3 text-right">{uCopy.headers.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((u, idx) => {
                  const rowNum = (pagination.page - 1) * pagination.limit + idx + 1;
                  const isSelf = Number(u.id) === Number(currentUserId);
                  const nextStatus = u.accountStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
                  const avatarCls = AVATAR_TONES[u.role] || "bg-slate-100 text-slate-700";

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/75">
                      <td className="px-3.5 py-3 text-xs font-semibold text-slate-500">{rowNum}</td>
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar
                            name={u.fullName}
                            avatarUrl={u.avatarUrl}
                            verified={Boolean(u.emailVerified)}
                            verifiedTitle={ap.profile?.verifiedUser || "Verified User"}
                            size="md"
                            toneClass={avatarCls}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">{u.fullName}</p>
                            {u.business?.businessName && (
                              <p className="truncate text-[11px] text-slate-500">
                                {u.business.businessName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-700">
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                          <span className="truncate">{u.email}</span>
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Phone className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                          <span>{u.mobile || "—"}</span>
                        </p>
                      </td>
                      <td className="px-3.5 py-3">
                        <StatusBadge value={u.role} />
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs text-slate-700">
                        {u.staffProfile?.employeeId || "—"}
                      </td>
                      <td className="px-3.5 py-3">
                        <StatusBadge value={u.accountStatus} showDot />
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs text-slate-600">
                        {formatDateTime(u.lastLoginAt)}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs text-slate-600">
                        {formatShortDate(u.createdAt)}
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedUserId(u.id)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden />
                            {ap.viewBtn}
                          </Button>

                          <Popover
                            open={openMenuId === u.id}
                            onOpenChange={(isOpen) => setOpenMenuId(isOpen ? u.id : null)}
                          >
                            <PopoverTrigger asChild>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                aria-label={`More actions for ${u.fullName}`}
                                className="px-2"
                              >
                                <MoreHorizontal className="h-4 w-4" aria-hidden />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-48 p-1.5 text-xs">
                              <button
                                type="button"
                                disabled={isSelf && nextStatus === "SUSPENDED"}
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setStatusReason("");
                                  setStatusModal({ user: u, nextStatus });
                                }}
                                className={cn(
                                  "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium transition disabled:cursor-not-allowed disabled:opacity-45",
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
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setResetModalUser(u);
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
          loading={usersQuery.isFetching}
          onPageChange={(p) => setQuery((q) => ({ ...q, page: p }))}
          onLimitChange={(lim) => setQuery((q) => ({ ...q, page: 1, limit: lim }))}
        />
      </div>

      {/* User Detail Drawer */}
      <AdminDrawer
        open={Boolean(selectedUserId)}
        onClose={() => setSelectedUserId(null)}
        title={uCopy.detailTitle}
      >
        {detailQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : detailQuery.isError ? (
          <ErrorBanner message={detailQuery.error?.message || ap.loadError} />
        ) : (
          detailQuery.data?.user && (
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar
                      name={detailQuery.data.user.fullName}
                      avatarUrl={detailQuery.data.user.avatarUrl}
                      verified={Boolean(detailQuery.data.user.emailVerified)}
                      verifiedTitle={ap.profile?.verifiedUser || "Verified User"}
                      size="md"
                    />
                    <div>
                      <h3 className="text-base font-bold text-[#1F2A6B]">
                        {detailQuery.data.user.fullName}
                      </h3>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {detailQuery.data.user.emailVerified
                          ? ap.profile?.verifiedUser || "Verified User"
                          : ap.profile?.unverifiedUser || "Pending Verification"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <StatusBadge value={detailQuery.data.user.role} />
                    <StatusBadge value={detailQuery.data.user.accountStatus} showDot />
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="break-all font-semibold">{detailQuery.data.user.email}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Mobile</dt>
                    <dd className="font-semibold">{detailQuery.data.user.mobile}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Created At</dt>
                    <dd>{formatDateTime(detailQuery.data.user.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Last Login</dt>
                    <dd>{formatDateTime(detailQuery.data.user.lastLoginAt)}</dd>
                  </div>
                </dl>
              </div>

              {detailQuery.data.user.staffProfile && (
                <div className="rounded-xl border border-slate-200 p-4 text-xs">
                  <h4 className="mb-2 font-bold text-[#1F2A6B]">Staff Profile</h4>
                  <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <dt className="text-slate-500">Employee ID</dt>
                      <dd className="font-semibold break-words">
                        {detailQuery.data.user.staffProfile.employeeId}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Designation</dt>
                      <dd className="break-words">
                        {detailQuery.data.user.staffProfile.designation}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Department</dt>
                      <dd className="break-words">
                        {detailQuery.data.user.staffProfile.department}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Jurisdiction</dt>
                      <dd className="break-words">
                        {detailQuery.data.user.staffProfile.district},{" "}
                        {detailQuery.data.user.staffProfile.state}
                      </dd>
                    </div>
                    {detailQuery.data.user.staffProfile.testCentreName && (
                      <div className="sm:col-span-2">
                        <dt className="text-slate-500">Test Centre</dt>
                        <dd className="font-semibold break-words">
                          {detailQuery.data.user.staffProfile.testCentreName}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}

              {detailQuery.data.user.business && (
                <div className="rounded-xl border border-slate-200 p-4 text-xs">
                  <h4 className="mb-2 font-bold text-[#1F2A6B]">Linked Business</h4>
                  <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Business Name</dt>
                      <dd className="font-semibold break-words">
                        {detailQuery.data.user.business.businessName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Type</dt>
                      <dd>{detailQuery.data.user.business.businessType}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">GST / Licence</dt>
                      <dd>{detailQuery.data.user.business.registrationNumber || "—"}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          )
        )}
      </AdminDrawer>

      {/* Create Staff Modal */}
      <AdminModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={uCopy.createModalTitle}
        subtitle={uCopy.createModalSubtitle}
        icon={UserPlus}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit((vals) => createMutation.mutate(vals))} className="space-y-4">
          <datalist id="ms-staff-states">
            {INDIA_STATES_AND_UTS.map((st) => (
              <option key={st} value={st} />
            ))}
          </datalist>

          {/* Section 1: Identity & Official Contact */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[#EAF2FF] text-[#1F4BB8]">
                <UserCheck className="h-3.5 w-3.5" aria-hidden />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {uCopy.sections?.identity || "Identity & Official Contact"}
              </h3>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <IconField
                id="staff-fullName"
                label={uCopy.fields.fullName}
                icon={User}
                required
                placeholder="e.g. Rajesh Kumar Sharma"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.fullName?.message}
                {...register("fullName")}
              />
              <IconField
                id="staff-email"
                label={uCopy.fields.email}
                icon={Mail}
                type="email"
                required
                placeholder="officer@maanaksetu.gov.in"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.email?.message}
                {...register("email")}
              />
              <IconField
                id="staff-mobile"
                label={uCopy.fields.mobile}
                icon={Phone}
                required
                maxLength={10}
                placeholder="10-digit Indian mobile number"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.mobile?.message}
                {...register("mobile")}
              />
              <IconField
                id="staff-empId"
                label={uCopy.fields.employeeId}
                icon={IdCard}
                required
                placeholder="LMO-2026-01"
                inputClassName="h-9 2xl:h-9 border-slate-300 font-mono uppercase"
                error={errors.employeeId?.message}
                {...register("employeeId")}
              />
            </div>
          </div>

          {/* Section 2: Portal Role, Designation & Department */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[#FFF3E4] text-[#F28C28]">
                <Briefcase className="h-3.5 w-3.5" aria-hidden />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {uCopy.sections?.roleAssignment || "Role, Designation & Department"}
              </h3>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <Label
                  htmlFor="staff-role"
                  className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
                >
                  {uCopy.fields.role} <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <ShieldCheck
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#1F2A6B]"
                    aria-hidden
                  />
                  <select
                    id="staff-role"
                    {...register("role")}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-xs font-semibold text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:text-sm"
                  >
                    <option value="OFFICER">Officer (LMO)</option>
                    <option value="GATC">Test Centre (GATC)</option>
                    <option value="CONTROLLER">Controller</option>
                    <option value="ADMIN">Administrator</option>
                  </select>
                </div>
                {uCopy.roleHints?.[selectedRoleForCreate] && (
                  <p className="mt-1 rounded-md bg-[#EEF4FF]/70 px-2.5 py-1 text-[11px] font-medium text-[#1F2A6B]">
                    {uCopy.roleHints[selectedRoleForCreate]}
                  </p>
                )}
              </div>

              <IconField
                id="staff-designation"
                label={uCopy.fields.designation}
                icon={Award}
                required
                placeholder="e.g. Legal Metrology Inspector"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.designation?.message}
                {...register("designation")}
              />

              <div className="sm:col-span-2">
                <IconField
                  id="staff-department"
                  label={uCopy.fields.department}
                  icon={Building2}
                  required
                  placeholder="Legal Metrology Department"
                  inputClassName="h-9 2xl:h-9 border-slate-300"
                  error={errors.department?.message}
                  {...register("department")}
                />
              </div>

              {selectedRoleForCreate === "GATC" && (
                <div className="space-y-1 rounded-lg border border-[#DFD2FF] bg-[#F8F5FF] p-3 sm:col-span-2">
                  <Label htmlFor="staff-tc" className="text-[11px] font-semibold text-[#1F2A6B]">
                    {uCopy.fields.testCentre}
                  </Label>
                  <div className="relative">
                    <FlaskConical
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7C3AED]"
                      aria-hidden
                    />
                    <select
                      id="staff-tc"
                      {...register("testCentreId")}
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:text-sm"
                    >
                      <option value="">— None —</option>
                      {(testCentresQuery.data?.items || []).map((tc) => (
                        <option key={tc.id} value={tc.id}>
                          {tc.name} ({tc.licenceNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Jurisdiction & Posting */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[#EAF9EF] text-[#1E9E4A]">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {uCopy.sections?.jurisdiction || "Jurisdiction & Posting"}
              </h3>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <IconField
                id="staff-state"
                label={uCopy.fields.state}
                icon={MapPin}
                required
                list="ms-staff-states"
                placeholder="Select or type State / UT"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.state?.message}
                {...register("state")}
              />
              <IconField
                id="staff-district"
                label={uCopy.fields.district}
                icon={MapPin}
                required
                placeholder="e.g. New Delhi"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.district?.message}
                {...register("district")}
              />
            </div>
          </div>

          {/* Security Dispatch Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#FDE0B8] bg-[#FFF9F2] px-3.5 py-2.5 text-xs text-slate-700">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#F28C28]" aria-hidden />
            <p className="leading-relaxed">{uCopy.credentialNotice}</p>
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
              <UserPlus className="h-4 w-4" aria-hidden />
              {ap.createBtn}
            </Button>
          </div>
        </form>
      </AdminModal>

      {/* Suspend / Activate Confirmation Modal with Reason */}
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
                id: statusModal.user.id,
                status: statusModal.nextStatus,
                reason: statusReason.trim(),
              });
            }}
            className="space-y-3 text-xs sm:text-sm"
          >
            <p className="text-slate-700">
              {statusModal.user.fullName} ({statusModal.user.email}) &rarr;{" "}
              <StatusBadge value={statusModal.nextStatus} showDot />
            </p>
            <div className="space-y-1">
              <Label htmlFor="status-reason">{uCopy.reasonLabel}</Label>
              <Textarea
                id="status-reason"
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

      {/* Reset Temporary Password Confirmation Modal */}
      <AdminModal
        open={Boolean(resetModalUser)}
        onClose={() => setResetModalUser(null)}
        title={uCopy.confirmResetTitle}
        icon={KeyRound}
      >
        {resetModalUser && (
          <div className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-700">{uCopy.confirmResetDesc}</p>
            <p className="rounded-lg bg-slate-50 p-3 font-semibold text-[#1F2A6B]">
              {resetModalUser.fullName} ({resetModalUser.email})
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setResetModalUser(null)}>
                {ap.cancelBtn}
              </Button>
              <Button
                type="button"
                disabled={resetMutation.isPending}
                onClick={() => resetMutation.mutate(resetModalUser.id)}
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
