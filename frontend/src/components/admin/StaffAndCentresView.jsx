import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Edit3,
  FlaskConical,
  IdCard,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { getInitials, INDIA_STATES_AND_UTS } from "@/components/admin/adminFormat";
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
  createAdminTestCentre,
  fetchAdminTestCentres,
  fetchAdminUsers,
  updateAdminTestCentre,
} from "@/services/admin";

const testCentreSchema = z.object({
  name: z.string().trim().min(3, "Centre name must be at least 3 characters").max(200),
  licenceNumber: z.string().trim().min(3, "Enter licence number").max(64),
  state: z.string().trim().min(2, "Enter state").max(80),
  district: z.string().trim().min(2, "Enter district").max(80),
  address: z.string().trim().min(5, "Enter full address").max(500),
  contactEmail: z.string().trim().email("Enter valid contact email").max(255),
  contactMobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter valid 10-digit mobile number"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export function StaffAndCentresView() {
  const { t } = useSite();
  const ap = t.adminPanel;
  const sc = ap.staffCentres;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState("staff");
  const [staffQuery, setStaffQuery] = useState({ page: 1, limit: 20, search: "", role: "OFFICER" });
  const [staffSearch, setStaffSearch] = useState("");
  const [centreQuery, setCentreQuery] = useState({ page: 1, limit: 20, search: "", status: "ALL" });
  const [centreSearch, setCentreSearch] = useState("");
  const [modalMode, setModalMode] = useState(null); // null | { type: 'create' | 'edit', centre?: obj }

  useEffect(() => {
    const trimmed = staffSearch.trim();
    if (trimmed === staffQuery.search) return undefined;
    const timer = setTimeout(() => {
      setStaffQuery((q) => ({ ...q, page: 1, search: trimmed }));
    }, 300);
    return () => clearTimeout(timer);
  }, [staffSearch, staffQuery.search]);

  useEffect(() => {
    const trimmed = centreSearch.trim();
    if (trimmed === centreQuery.search) return undefined;
    const timer = setTimeout(() => {
      setCentreQuery((q) => ({ ...q, page: 1, search: trimmed }));
    }, 300);
    return () => clearTimeout(timer);
  }, [centreSearch, centreQuery.search]);

  const staffRes = useQuery({
    queryKey: ["admin", "staff-directory", staffQuery],
    queryFn: () => fetchAdminUsers(staffQuery),
    enabled: tab === "staff",
  });

  const centresRes = useQuery({
    queryKey: ["admin", "test-centres", centreQuery],
    queryFn: () => fetchAdminTestCentres(centreQuery),
    enabled: tab === "centres",
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(testCentreSchema),
    defaultValues: {
      name: "",
      licenceNumber: "",
      state: "",
      district: "",
      address: "",
      contactEmail: "",
      contactMobile: "",
      status: "ACTIVE",
    },
  });

  const openCreateModal = () => {
    reset({
      name: "",
      licenceNumber: "",
      state: "",
      district: "",
      address: "",
      contactEmail: "",
      contactMobile: "",
      status: "ACTIVE",
    });
    setModalMode({ type: "create" });
  };

  const openEditModal = (centre) => {
    reset({
      name: centre.name,
      licenceNumber: centre.licenceNumber,
      state: centre.state,
      district: centre.district,
      address: centre.address,
      contactEmail: centre.contactEmail,
      contactMobile: centre.contactMobile,
      status: centre.status,
    });
    setModalMode({ type: "edit", centre });
  };

  const saveMutation = useMutation({
    mutationFn: (vals) =>
      modalMode?.type === "edit"
        ? updateAdminTestCentre(modalMode.centre.id, vals)
        : createAdminTestCentre(vals),
    onSuccess: (res) => {
      toast.success(res.message);
      setModalMode(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "test-centres"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const staffItems = staffRes.data?.items || [];
  const staffPagination = staffRes.data?.pagination || {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  };
  const centreItems = centresRes.data?.items || [];
  const centrePagination = centresRes.data?.pagination || {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={FlaskConical}
        title={sc.title}
        subtitle={sc.subtitle}
        actions={
          <Button
            type="button"
            onClick={openCreateModal}
            className="bg-[#F28C28] text-white shadow-2xs hover:bg-[#d97719]"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {sc.addCentreBtn}
          </Button>
        }
      />

      {/* Segmented Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
        <Button
          type="button"
          size="sm"
          variant={tab === "staff" ? "default" : "ghost"}
          onClick={() => setTab("staff")}
          className={tab === "staff" ? "bg-[#1F2A6B] text-white" : "text-slate-700"}
        >
          <Users className="h-4 w-4" aria-hidden />
          {sc.staffTab}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === "centres" ? "default" : "ghost"}
          onClick={() => setTab("centres")}
          className={tab === "centres" ? "bg-[#1F2A6B] text-white" : "text-slate-700"}
        >
          <FlaskConical className="h-4 w-4" aria-hidden />
          {sc.centresTab}
        </Button>
      </div>

      {tab === "staff" ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <div className="relative w-full min-w-0 sm:min-w-[220px] sm:flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <Input
                type="search"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder={sc.searchStaffPlaceholder}
                className="h-9 pr-8 pl-9 text-xs sm:text-sm"
              />
              {staffSearch && (
                <button
                  type="button"
                  onClick={() => setStaffSearch("")}
                  aria-label={ap.clearBtn}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
            </div>
            <select
              aria-label={ap.users.headers.role}
              value={staffQuery.role}
              onChange={(e) => setStaffQuery((q) => ({ ...q, page: 1, role: e.target.value }))}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
            >
              <option value="OFFICER">Officer (LMO)</option>
              <option value="GATC">GATC</option>
              <option value="CONTROLLER">Controller</option>
              <option value="ADMIN">Admin</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setStaffSearch("");
                setStaffQuery({ page: 1, limit: 20, search: "", role: "OFFICER" });
              }}
              className="h-9 gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              {ap.clearBtn}
            </Button>
          </div>

          {staffRes.isLoading ? (
            <TableSkeleton rows={5} />
          ) : staffRes.isError ? (
            <ErrorBanner
              message={staffRes.error?.message || ap.loadError}
              onRetry={() => staffRes.refetch()}
              retryLabel={ap.retryBtn}
            />
          ) : (
            <>
              {staffItems.length === 0 ? (
                <EmptyState message={ap.users.emptyText} />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                  <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-sm">
                    <thead className="border-b border-slate-200 bg-[#EEF4FF] text-[11px] font-bold uppercase tracking-wide text-[#1F2A6B]">
                      <tr>
                        <th className="w-12 px-3.5 py-3">#</th>
                        <th className="px-3.5 py-3">Official</th>
                        <th className="px-3.5 py-3">Role & Employee ID</th>
                        <th className="px-3.5 py-3">Department / Designation</th>
                        <th className="px-3.5 py-3">Jurisdiction / Lab</th>
                        <th className="px-3.5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staffItems.map((u, idx) => {
                        const rowNum = (staffPagination.page - 1) * staffPagination.limit + idx + 1;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/75">
                            <td className="px-3.5 py-3 text-xs font-semibold text-slate-500">
                              {rowNum}
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-100 text-xs font-bold text-[#1F4BB8]"
                                  aria-hidden
                                >
                                  {getInitials(u.fullName)}
                                </span>
                                <div>
                                  <p className="font-bold text-slate-900">{u.fullName}</p>
                                  <p className="flex items-center gap-1 text-xs text-slate-500">
                                    <Mail className="h-3 w-3 shrink-0" aria-hidden />
                                    {u.email}
                                  </p>
                                  <p className="flex items-center gap-1 text-[11px] text-slate-500">
                                    <Phone className="h-3 w-3 shrink-0" aria-hidden />
                                    {u.mobile}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-3.5 py-3">
                              <StatusBadge value={u.role} />
                              <p className="mt-1 font-mono text-[11px] text-slate-600">
                                {u.staffProfile?.employeeId || "—"}
                              </p>
                            </td>
                            <td className="px-3.5 py-3 text-xs text-slate-700">
                              <p className="font-semibold">{u.staffProfile?.designation || "—"}</p>
                              <p className="text-slate-500">{u.staffProfile?.department || "—"}</p>
                            </td>
                            <td className="px-3.5 py-3 text-xs text-slate-700">
                              <p>
                                {u.staffProfile
                                  ? `${u.staffProfile.district}, ${u.staffProfile.state}`
                                  : "—"}
                              </p>
                              {u.staffProfile?.testCentreName && (
                                <p className="mt-0.5 font-medium text-[#1F2A6B]">
                                  {u.staffProfile.testCentreName}
                                </p>
                              )}
                            </td>
                            <td className="px-3.5 py-3">
                              <StatusBadge value={u.accountStatus} showDot />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <PaginationBar
                pagination={staffPagination}
                copy={t.dashboard}
                loading={staffRes.isFetching}
                onPageChange={(p) => setStaffQuery((q) => ({ ...q, page: p }))}
                onLimitChange={(lim) => setStaffQuery((q) => ({ ...q, page: 1, limit: lim }))}
              />
            </>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <div className="relative w-full min-w-0 sm:min-w-[220px] sm:flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <Input
                type="search"
                value={centreSearch}
                onChange={(e) => setCentreSearch(e.target.value)}
                placeholder={sc.searchCentresPlaceholder}
                className="h-9 pr-8 pl-9 text-xs sm:text-sm"
              />
              {centreSearch && (
                <button
                  type="button"
                  onClick={() => setCentreSearch("")}
                  aria-label={ap.clearBtn}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
            </div>
            <select
              aria-label="Test centre status"
              value={centreQuery.status}
              onChange={(e) => setCentreQuery((q) => ({ ...q, page: 1, status: e.target.value }))}
              className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:w-auto"
            >
              <option value="ALL">{ap.users.allStatuses}</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setCentreSearch("");
                setCentreQuery({ page: 1, limit: 20, search: "", status: "ALL" });
              }}
              className="h-9 gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              {ap.clearBtn}
            </Button>
          </div>

          {centresRes.isLoading ? (
            <TableSkeleton rows={5} />
          ) : centresRes.isError ? (
            <ErrorBanner
              message={centresRes.error?.message || ap.loadError}
              onRetry={() => centresRes.refetch()}
              retryLabel={ap.retryBtn}
            />
          ) : (
            <>
              {centreItems.length === 0 ? (
                <EmptyState
                  message="No test centres found."
                  actionLabel={sc.addCentreBtn}
                  onAction={openCreateModal}
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                  <table className="w-full min-w-[820px] border-collapse text-left text-xs sm:text-sm">
                    <thead className="border-b border-slate-200 bg-[#EEF4FF] text-[11px] font-bold uppercase tracking-wide text-[#1F2A6B]">
                      <tr>
                        <th className="w-12 px-3.5 py-3">#</th>
                        <th className="px-3.5 py-3">{sc.fields.name}</th>
                        <th className="px-3.5 py-3">{sc.fields.licenceNumber}</th>
                        <th className="px-3.5 py-3">Location</th>
                        <th className="px-3.5 py-3">Contact</th>
                        <th className="px-3.5 py-3">Status & Staff</th>
                        <th className="px-3.5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {centreItems.map((tc, idx) => {
                        const rowNum =
                          (centrePagination.page - 1) * centrePagination.limit + idx + 1;
                        return (
                          <tr key={tc.id} className="hover:bg-slate-50/75">
                            <td className="px-3.5 py-3 text-xs font-semibold text-slate-500">
                              {rowNum}
                            </td>
                            <td className="px-3.5 py-3 font-bold text-slate-900">{tc.name}</td>
                            <td className="px-3.5 py-3 font-mono text-xs text-[#1F2A6B]">
                              {tc.licenceNumber}
                            </td>
                            <td className="px-3.5 py-3 text-xs text-slate-700">
                              <p className="font-semibold">
                                {tc.district}, {tc.state}
                              </p>
                              <p className="max-w-xs truncate text-slate-500">{tc.address}</p>
                            </td>
                            <td className="px-3.5 py-3 text-xs text-slate-600">
                              <p className="flex items-center gap-1">
                                <Mail className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                                {tc.contactEmail}
                              </p>
                              <p className="flex items-center gap-1 text-[11px] text-slate-500">
                                <Phone className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
                                {tc.contactMobile}
                              </p>
                            </td>
                            <td className="px-3.5 py-3">
                              <StatusBadge value={tc.status} showDot />
                              <p className="mt-1 text-[11px] text-slate-500">
                                Staff linked: {tc.assignedStaffCount}
                              </p>
                            </td>
                            <td className="px-3.5 py-3 text-right">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openEditModal(tc)}
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden />
                                {ap.editBtn}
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
                pagination={centrePagination}
                copy={t.dashboard}
                loading={centresRes.isFetching}
                onPageChange={(p) => setCentreQuery((q) => ({ ...q, page: p }))}
                onLimitChange={(lim) => setCentreQuery((q) => ({ ...q, page: 1, limit: lim }))}
              />
            </>
          )}
        </div>
      )}

      {/* Test Centre Create / Edit Modal */}
      <AdminModal
        open={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={modalMode?.type === "edit" ? sc.editCentreTitle : sc.createCentreTitle}
        subtitle={sc.centreModalSubtitle}
        icon={FlaskConical}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit((vals) => saveMutation.mutate(vals))} className="space-y-4">
          <datalist id="ms-centre-states">
            {INDIA_STATES_AND_UTS.map((stateName) => (
              <option key={stateName} value={stateName} />
            ))}
          </datalist>

          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <Building2 className="h-4 w-4 text-[#1F2A6B]" aria-hidden />
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {sc.sections.identity}
              </h4>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <IconField
                  id="tc-name"
                  label={sc.fields.name}
                  icon={FlaskConical}
                  required
                  placeholder="e.g. Delhi State Metrology Verification Lab"
                  inputClassName="h-9 2xl:h-9 border-slate-300"
                  error={errors.name?.message}
                  {...register("name")}
                />
              </div>
              <IconField
                id="tc-licence"
                label={sc.fields.licenceNumber}
                icon={IdCard}
                required
                placeholder="GATC-DL-2026-001"
                inputClassName="h-9 2xl:h-9 border-slate-300 font-mono uppercase"
                error={errors.licenceNumber?.message}
                {...register("licenceNumber")}
              />
              <div className="space-y-1">
                <Label
                  htmlFor="tc-status"
                  className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
                >
                  {sc.fields.status} <span className="text-destructive">*</span>
                </Label>
                <select
                  id="tc-status"
                  {...register("status")}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none sm:text-sm"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <Mail className="h-4 w-4 text-[#1F2A6B]" aria-hidden />
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {sc.sections.contact}
              </h4>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <IconField
                id="tc-email"
                label={sc.fields.contactEmail}
                icon={Mail}
                type="email"
                required
                placeholder="lab.director@maanaksetu.gov.in"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.contactEmail?.message}
                {...register("contactEmail")}
              />
              <IconField
                id="tc-mobile"
                label={sc.fields.contactMobile}
                icon={Phone}
                required
                maxLength={10}
                placeholder="9811001122"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.contactMobile?.message}
                {...register("contactMobile")}
              />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
              <MapPin className="h-4 w-4 text-[#1F2A6B]" aria-hidden />
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#1F2A6B]">
                {sc.sections.location}
              </h4>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <IconField
                id="tc-state"
                label={sc.fields.state}
                icon={MapPin}
                required
                list="ms-centre-states"
                placeholder="Select or type State / UT"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.state?.message}
                {...register("state")}
              />
              <IconField
                id="tc-district"
                label={sc.fields.district}
                icon={MapPin}
                required
                placeholder="e.g. New Delhi"
                inputClassName="h-9 2xl:h-9 border-slate-300"
                error={errors.district?.message}
                {...register("district")}
              />
              <div className="space-y-1 sm:col-span-2">
                <Label
                  htmlFor="tc-address"
                  className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
                >
                  {sc.fields.address} <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="tc-address"
                  rows={2}
                  placeholder="Plot / Wing number, industrial area or complex address..."
                  className="rounded-lg border-slate-300 bg-white text-xs sm:text-sm"
                  {...register("address")}
                />
                {errors.address && (
                  <p className="text-xs text-rose-600">{errors.address.message}</p>
                )}
              </div>
            </div>
          </section>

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
              <FlaskConical className="h-4 w-4" aria-hidden />
              {ap.saveBtn}
            </Button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
