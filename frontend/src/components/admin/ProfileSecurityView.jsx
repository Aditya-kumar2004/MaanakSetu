import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  IdCard,
  Lock,
  Mail,
  MapPin,
  Phone,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  formatAuditActionLabel,
  formatAuditSummary,
  formatDateTime,
  formatShortDate,
  ROLE_DISPLAY_LABELS,
} from "@/components/admin/adminFormat";
import {
  PageHeader,
  StatusBadge,
  TableSkeleton,
  UserAvatar,
  VerifiedTick,
} from "@/components/admin/AdminUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSite } from "@/i18n/useSite";
import { passwordStrength } from "@/lib/password";
import { cn } from "@/lib/utils";
import { fetchAdminAuditLogs, fetchAdminOverview } from "@/services/admin";
import { changePassword, updateProfile } from "@/services/auth";

const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine((p) => passwordStrength(p) >= 3, "Add uppercase, lowercase, a number, or a symbol"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((vals) => vals.newPassword === vals.confirmPassword, {
    path: ["confirmPassword"],
    message: "New passwords do not match",
  });

const editProfileSchema = z.object({
  fullName: z.string().trim().min(3, "Full name must be at least 3 characters").max(120),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  designation: z.string().trim().min(2, "Enter designation").max(120),
  department: z.string().trim().min(2, "Enter department").max(120),
  state: z.string().trim().min(2, "Enter state").max(80),
  district: z.string().trim().min(2, "Enter district").max(80),
});

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

async function compressAvatarFile(file) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Please select a PNG, JPG, or WebP image file.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image file size must be under 5 MB.");
  }

  const rawDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.readAsDataURL(file);
  });

  const isJsdom =
    typeof navigator !== "undefined" && /jsdom/i.test(String(navigator.userAgent || ""));
  const canvas =
    !isJsdom && typeof document !== "undefined" ? document.createElement("canvas") : null;
  const ctx = canvas?.getContext?.("2d");
  if (!ctx || typeof Image === "undefined") {
    return rawDataUrl;
  }

  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      const timer = setTimeout(() => reject(new Error("Image decode timeout.")), 3000);
      image.onload = () => {
        clearTimeout(timer);
        resolve(image);
      };
      image.onerror = () => {
        clearTimeout(timer);
        reject(new Error("Invalid image format."));
      };
      image.src = rawDataUrl;
    });

    const size = 256;
    canvas.width = size;
    canvas.height = size;

    const minDim = Math.min(img.width, img.height) || size;
    const sx = Math.max(0, (img.width - minDim) / 2);
    const sy = Math.max(0, (img.height - minDim) / 2);
    ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

    const compressed = canvas.toDataURL("image/jpeg", 0.85);
    return compressed && compressed.length < 380000 ? compressed : rawDataUrl;
  } catch {
    return rawDataUrl;
  }
}

export function ProfileSecurityView({ user, onPasswordChanged }) {
  const { t, lang, setLang } = useSite();
  const ap = t.adminPanel;
  const pCopy = ap.profile;
  const tabsCopy = pCopy.tabs || {};
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState(user?.mustChangePassword ? "security" : "profile");
  const [editingProfile, setEditingProfile] = useState(false);

  const savedSettings = user?.adminSettings || {};
  const [settingsForm, setSettingsForm] = useState({
    defaultPageSize: savedSettings.defaultPageSize || 10,
    defaultLandingRoute: savedSettings.defaultLandingRoute || "/admin",
    grievanceSlaDays: savedSettings.grievanceSlaDays || 7,
    preferredLanguage: savedSettings.preferredLanguage || lang || "en",
    sidebarCollapsedDefault: Boolean(savedSettings.sidebarCollapsedDefault),
    showVerifiedBadges: savedSettings.showVerifiedBadges !== false,
    includeDesignationInReplies: savedSettings.includeDesignationInReplies !== false,
    emailReplySignature:
      savedSettings.emailReplySignature || "MaanakSetu Support Desk — Legal Metrology Portal",
  });

  useEffect(() => {
    const s = user?.adminSettings || {};
    setSettingsForm({
      defaultPageSize: s.defaultPageSize || 10,
      defaultLandingRoute: s.defaultLandingRoute || "/admin",
      grievanceSlaDays: s.grievanceSlaDays || 7,
      preferredLanguage: s.preferredLanguage || lang || "en",
      sidebarCollapsedDefault: Boolean(s.sidebarCollapsedDefault),
      showVerifiedBadges: s.showVerifiedBadges !== false,
      includeDesignationInReplies: s.includeDesignationInReplies !== false,
      emailReplySignature:
        s.emailReplySignature || "MaanakSetu Support Desk — Legal Metrology Portal",
    });
  }, [user?.adminSettings, lang]);

  useEffect(() => {
    if (user?.mustChangePassword) {
      setActiveTab("security");
    }
  }, [user?.mustChangePassword]);

  // Live overview info shown on Admin My Profile scope card
  const overviewQuery = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: fetchAdminOverview,
    enabled: activeTab === "profile",
  });

  // Password form
  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    watch: watchPwd,
    reset: resetPwd,
    formState: { errors: pwdErrors },
  } = useForm({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const newPwdValue = watchPwd("newPassword") || "";
  const confirmValue = watchPwd("confirmPassword") || "";

  const rules = [
    { label: "8+ chars", ok: newPwdValue.length >= 8 },
    { label: "Uppercase", ok: /[A-Z]/.test(newPwdValue) },
    { label: "Lowercase", ok: /[a-z]/.test(newPwdValue) },
    { label: "Digit", ok: /\d/.test(newPwdValue) },
    { label: "Symbol", ok: /[^A-Za-z0-9]/.test(newPwdValue) },
    { label: "Matches", ok: newPwdValue.length > 0 && newPwdValue === confirmValue },
  ];

  const pwdMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }) =>
      changePassword({ currentPassword, newPassword }),
    onSuccess: (res) => {
      toast.success(res.message || "Password updated.");
      resetPwd();
      onPasswordChanged?.();
    },
    onError: (err) => toast.error(err.message),
  });

  // Profile edit form
  const {
    register: registerProf,
    handleSubmit: handleProfSubmit,
    reset: resetProf,
    formState: { errors: profErrors },
  } = useForm({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      mobile: user?.mobile || "",
      designation: user?.staffProfile?.designation || "System Administrator",
      department: user?.staffProfile?.department || "Legal Metrology Division",
      state: user?.staffProfile?.state || "Delhi",
      district: user?.staffProfile?.district || "New Delhi",
    },
  });

  useEffect(() => {
    resetProf({
      fullName: user?.fullName || "",
      mobile: user?.mobile || "",
      designation: user?.staffProfile?.designation || "System Administrator",
      department: user?.staffProfile?.department || "Legal Metrology Division",
      state: user?.staffProfile?.state || "Delhi",
      district: user?.staffProfile?.district || "New Delhi",
    });
  }, [user, resetProf]);

  const profileMutation = useMutation({
    mutationFn: (vals) => updateProfile(vals),
    onSuccess: (res) => {
      toast.success(res.message || "Profile updated.");
      setEditingProfile(false);
      queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "profile-activity"] });
      onPasswordChanged?.();
    },
    onError: (err) => toast.error(err.message),
  });

  const avatarMutation = useMutation({
    mutationFn: (nextAvatarUrl) => updateProfile({ avatarUrl: nextAvatarUrl }),
    onSuccess: (res) => {
      toast.success(res.message || "Profile photo updated.");
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "profile-activity"] });
      onPasswordChanged?.();
    },
    onError: (err) => toast.error(err.message),
  });

  const settingsMutation = useMutation({
    mutationFn: (nextSettings) => updateProfile({ adminSettings: nextSettings }),
    onSuccess: (res, vars) => {
      toast.success(res.message || "Admin dashboard settings saved.");
      if (vars.preferredLanguage && vars.preferredLanguage !== lang) {
        setLang(vars.preferredLanguage);
      }
      queryClient.invalidateQueries({ queryKey: ["admin", "audit-logs"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "profile-activity"] });
      onPasswordChanged?.();
    },
    onError: (err) => toast.error(err.message),
  });

  const handlePhotoSelected = async (event) => {
    const file = event.target.files?.[0];
    try {
      event.target.value = "";
    } catch {
      // Ignore synthetic read-only event targets in test environments
    }
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file);
      avatarMutation.mutate(dataUrl);
    } catch (err) {
      toast.error(err.message || "Could not process selected photo.");
    }
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    settingsMutation.mutate({
      defaultPageSize: Number(settingsForm.defaultPageSize),
      defaultLandingRoute: settingsForm.defaultLandingRoute,
      grievanceSlaDays: Number(settingsForm.grievanceSlaDays),
      preferredLanguage: settingsForm.preferredLanguage,
      sidebarCollapsedDefault: Boolean(settingsForm.sidebarCollapsedDefault),
      showVerifiedBadges: Boolean(settingsForm.showVerifiedBadges),
      includeDesignationInReplies: Boolean(settingsForm.includeDesignationInReplies),
      emailReplySignature: settingsForm.emailReplySignature.trim(),
    });
  };

  const activityQuery = useQuery({
    queryKey: ["admin", "profile-activity", user?.email],
    queryFn: () => fetchAdminAuditLogs({ actor: user?.email || "", page: 1, limit: 8 }),
    enabled: activeTab === "activity" && Boolean(user?.email),
  });

  const roleLabel =
    ROLE_DISPLAY_LABELS[String(user?.role || "").toUpperCase()] || ap.adminRoleTitle;
  const staff = user?.staffProfile;
  const counts = overviewQuery.data?.counts;
  const openGrievancesCount =
    (counts?.grievancesByStatus?.OPEN ?? 0) + (counts?.grievancesByStatus?.IN_REVIEW ?? 0);

  const subTabs = [
    { id: "profile", label: tabsCopy.profile || "My Profile", icon: User },
    { id: "settings", label: tabsCopy.settings || "Admin Settings", icon: Settings },
    { id: "security", label: tabsCopy.security || "Security & Password", icon: Lock },
    { id: "activity", label: tabsCopy.activity || "Activity History", icon: History },
  ];

  return (
    <div className="space-y-5">
      <PageHeader icon={ShieldCheck} title={pCopy.title} subtitle={pCopy.subtitle} />

      <div className="grid items-start gap-5 lg:grid-cols-[295px_1fr]">
        {/* Left Identity & Photo Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="h-24 bg-gradient-to-b from-[#DDE9FF] via-[#EEF4FF] to-white" />
          <div className="-mt-12 px-5 pb-5 text-center">
            <div className="relative mx-auto inline-block">
              <UserAvatar
                name={user?.fullName}
                avatarUrl={user?.avatarUrl}
                verified={Boolean(user?.emailVerified)}
                verifiedTitle={pCopy.verifiedUser || "Verified User"}
                size="lg"
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoSelected}
              aria-label={pCopy.uploadPhotoBtn || "Upload Photo"}
              className="hidden"
            />

            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={avatarMutation.isPending}
                onClick={() => fileInputRef.current?.click()}
                className="h-7 gap-1 px-2.5 text-[11px] font-semibold text-[#1F2A6B]"
              >
                <Camera className="h-3 w-3" aria-hidden />
                {user?.avatarUrl ? pCopy.changePhotoBtn : pCopy.uploadPhotoBtn}
              </Button>
              {user?.avatarUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={avatarMutation.isPending}
                  onClick={() => avatarMutation.mutate(null)}
                  className="h-7 gap-1 border-rose-200 px-2 text-[11px] text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3 w-3" aria-hidden />
                  {pCopy.removePhotoBtn}
                </Button>
              )}
            </div>
            <p className="mt-1 text-[10px] text-slate-400">{pCopy.photoHint}</p>

            <h2 className="mt-3 text-lg font-extrabold text-[#1F2A6B]">{user?.fullName}</h2>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
              <span className="inline-block rounded-full border border-[#C7DCFF] bg-[#EEF4FF] px-3 py-0.5 text-xs font-semibold text-[#1F2A6B]">
                {roleLabel}
              </span>
              {user?.emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E9E4A]">
                  <VerifiedTick
                    title={pCopy.verifiedUser}
                    size="sm"
                    className="h-3.5 w-3.5 ring-0"
                  />
                  {pCopy.verifiedUser}
                </span>
              )}
            </div>

            <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-left text-xs text-slate-700">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <span className="truncate font-medium">{user?.email || "—"}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <span>{user?.mobile || "—"}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <IdCard className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <span className="font-mono font-semibold text-[#1F2A6B]">
                  {staff?.employeeId || "—"}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Briefcase className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <span className="truncate">{staff?.department || "Legal Metrology"}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <span>{staff ? `${staff.district}, ${staff.state}` : "New Delhi, Delhi"}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <span>
                  {pCopy.memberSince || "Member Since"}{" "}
                  {formatShortDate(user?.createdAt || user?.lastLoginAt)}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <span>Last Login: {formatDateTime(user?.lastLoginAt)}</span>
              </li>
            </ul>

            <div className="mt-5">
              <span
                className={cn(
                  "inline-flex w-full items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold",
                  user?.accountStatus === "SUSPENDED"
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-[#BCECCB] bg-[#EAF9EF] text-[#1E9E4A]",
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                {user?.accountStatus === "SUSPENDED"
                  ? "Suspended Account"
                  : pCopy.activeAccountBadge || "Active Account"}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Non-duplicated 4-Tab Workspace */}
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label={pCopy.title}
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {subTabs.map(({ id, label, icon: Icon }) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition sm:text-sm",
                    selected
                      ? "border-[#1F2A6B] bg-[#1F2A6B] text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: My Profile + Admin Portal Governance & Scope */}
          {activeTab === "profile" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-[#1F2A6B]" aria-hidden />
                    <h2 className="text-base font-bold text-[#1F2A6B]">
                      {pCopy.personalInfoTitle || pCopy.accountDetailsTitle}
                    </h2>
                  </div>
                  {!editingProfile && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingProfile(true)}
                      className="border-[#F28C28] text-[#d97719] hover:bg-[#FFF3E4]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden />
                      {pCopy.editProfileBtn || "Edit Profile"}
                    </Button>
                  )}
                </div>

                {editingProfile ? (
                  <form
                    onSubmit={handleProfSubmit((vals) => profileMutation.mutate(vals))}
                    className="grid gap-3.5 sm:grid-cols-2"
                  >
                    <div className="space-y-1">
                      <Label htmlFor="prof-fullName">Full Name *</Label>
                      <Input id="prof-fullName" {...registerProf("fullName")} />
                      {profErrors.fullName && (
                        <p className="text-xs text-rose-600">{profErrors.fullName.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="prof-mobile">Mobile Number *</Label>
                      <Input id="prof-mobile" maxLength={10} {...registerProf("mobile")} />
                      {profErrors.mobile && (
                        <p className="text-xs text-rose-600">{profErrors.mobile.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="prof-designation">Designation *</Label>
                      <Input id="prof-designation" {...registerProf("designation")} />
                      {profErrors.designation && (
                        <p className="text-xs text-rose-600">{profErrors.designation.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="prof-department">Department *</Label>
                      <Input id="prof-department" {...registerProf("department")} />
                      {profErrors.department && (
                        <p className="text-xs text-rose-600">{profErrors.department.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="prof-state">State / UT *</Label>
                      <Input id="prof-state" {...registerProf("state")} />
                      {profErrors.state && (
                        <p className="text-xs text-rose-600">{profErrors.state.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="prof-district">District *</Label>
                      <Input id="prof-district" {...registerProf("district")} />
                      {profErrors.district && (
                        <p className="text-xs text-rose-600">{profErrors.district.message}</p>
                      )}
                    </div>
                    <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 sm:col-span-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingProfile(false);
                          resetProf();
                        }}
                      >
                        {ap.cancelBtn}
                      </Button>
                      <Button
                        type="submit"
                        disabled={profileMutation.isPending}
                        className="bg-[#1F2A6B] text-white hover:bg-[#162055]"
                      >
                        {ap.saveBtn}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3.5 text-xs sm:text-sm">
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-600">
                          Full Name <span className="text-rose-600">*</span>
                        </p>
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3 py-2 font-medium text-slate-800">
                          <User className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                          <span>{user?.fullName || "—"}</span>
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-600">
                          Email Address <span className="text-rose-600">*</span>
                        </p>
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3 py-2 font-medium text-slate-800">
                          <span className="flex min-w-0 items-center gap-2">
                            <Mail className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                            <span className="truncate">{user?.email || "—"}</span>
                          </span>
                          {user?.emailVerified && (
                            <VerifiedTick title={pCopy.verifiedUser} size="sm" />
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-600">Designation</p>
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3 py-2 font-medium text-slate-800">
                          <Briefcase className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                          <span>{staff?.designation || roleLabel}</span>
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-600">
                          Mobile Number <span className="text-rose-600">*</span>
                        </p>
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3 py-2 font-medium text-slate-800">
                          <Phone className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                          <span>{user?.mobile || "—"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-3">
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-600">Department</p>
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3 py-2 font-medium text-slate-800">
                          <Building2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                          <span className="truncate">{staff?.department || "Legal Metrology"}</span>
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-600">State / UT</p>
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3 py-2 font-medium text-slate-800">
                          <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                          <span>{staff?.state || "Delhi"}</span>
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-600">District</p>
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] px-3 py-2 font-medium text-slate-800">
                          <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                          <span>{staff?.district || "New Delhi"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Useful Admin Dashboard Scope & Live Operational Summary (non-duplicative!) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-bold text-[#1F2A6B]">
                      <Activity className="h-4 w-4 text-[#F28C28]" aria-hidden />
                      {pCopy.portalScopeTitle}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">{pCopy.portalScopeSubtitle}</p>
                  </div>
                  <StatusBadge value="ACTIVE" label="PostgreSQL + Audit Trigger Live" showDot />
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FB] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Portal Directory
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-[#1F2A6B]">
                      {counts ? counts.totalUsers : "—"} Users
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {counts ? `${counts.businesses} registered businesses` : "Loading summary..."}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FB] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Grievance Queue
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-[#1F2A6B]">
                      {counts ? openGrievancesCount : "—"} Active
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {counts
                        ? `${counts.grievancesByStatus?.RESOLVED ?? 0} resolved of ${counts.totalGrievances}`
                        : "SLA monitoring active"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FB] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Support Enquiries
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-[#1F2A6B]">
                      {counts ? (counts.contactMessages?.last30Days ?? 0) : "—"} (30d)
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {counts
                        ? `${counts.contactMessages?.last7Days ?? 0} received in last 7 days`
                        : "Direct email reply enabled"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-[#F5F7FB] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Admin Privileges
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#1E9E4A]">Full Governance</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      RBAC, Staff Provisioning & CSV Exports
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Admin Settings */}
          {activeTab === "settings" && (
            <form
              onSubmit={handleSaveSettings}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2A6B]">
                  <SlidersHorizontal className="h-5 w-5 text-[#F28C28]" aria-hidden />
                  {pCopy.settingsTitle}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">{pCopy.settingsSubtitle}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="set-pageSize">Default Table Page Size</Label>
                  <select
                    id="set-pageSize"
                    value={settingsForm.defaultPageSize}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, defaultPageSize: Number(e.target.value) }))
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none"
                  >
                    <option value={10}>10 rows per page</option>
                    <option value={20}>20 rows per page</option>
                    <option value={50}>50 rows per page</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="set-landing">Default Landing Workspace</Label>
                  <select
                    id="set-landing"
                    value={settingsForm.defaultLandingRoute}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, defaultLandingRoute: e.target.value }))
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none"
                  >
                    <option value="/admin">Admin Overview</option>
                    <option value="/admin/users">Users Management</option>
                    <option value="/admin/grievances">Grievance Redressal Queue</option>
                    <option value="/admin/contact-messages">Contact Messages Inbox</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="set-sla">Overdue Grievance Escalation Threshold</Label>
                  <select
                    id="set-sla"
                    value={settingsForm.grievanceSlaDays}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, grievanceSlaDays: Number(e.target.value) }))
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none"
                  >
                    <option value={7}>7 days (Strict SLA)</option>
                    <option value={14}>14 days (Standard SLA)</option>
                    <option value={30}>30 days (Extended SLA)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="set-lang">Preferred Portal Language</Label>
                  <select
                    id="set-lang"
                    value={settingsForm.preferredLanguage}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, preferredLanguage: e.target.value }))
                    }
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none"
                  >
                    <option value="en">English</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="set-signature">Official Email Reply Signature Line</Label>
                  <Input
                    id="set-signature"
                    maxLength={240}
                    value={settingsForm.emailReplySignature}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, emailReplySignature: e.target.value }))
                    }
                    placeholder="MaanakSetu Support Desk — Legal Metrology Portal"
                  />
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-[#F5F7FB] p-4 text-xs">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="font-semibold text-slate-800">
                    Show Verified Green Checkmark Badges across User & Business tables
                  </span>
                  <input
                    type="checkbox"
                    checked={settingsForm.showVerifiedBadges}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, showVerifiedBadges: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#1F2A6B]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="font-semibold text-slate-800">
                    Collapse Admin Sidebar by Default on Desktop
                  </span>
                  <input
                    type="checkbox"
                    checked={settingsForm.sidebarCollapsedDefault}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, sidebarCollapsedDefault: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#1F2A6B]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="font-semibold text-slate-800">
                    Include Admin Designation in Contact Enquiry Email Replies
                  </span>
                  <input
                    type="checkbox"
                    checked={settingsForm.includeDesignationInReplies}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        includeDesignationInReplies: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#1F2A6B]"
                  />
                </label>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  disabled={settingsMutation.isPending}
                  className="bg-[#F28C28] text-white hover:bg-[#dc7a1a]"
                >
                  {settingsMutation.isPending ? pCopy.savingSettingsBtn : pCopy.saveSettingsBtn}
                </Button>
              </div>
            </form>
          )}

          {/* Tab 3: Security & Password (Merged cleanly without duplication) */}
          {activeTab === "security" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="mb-4 flex items-center gap-2">
                  <Lock className="h-5 w-5 text-[#1F2A6B]" aria-hidden />
                  <h2 className="text-base font-bold text-[#1F2A6B]">{pCopy.securityTitle}</h2>
                </div>

                <form
                  onSubmit={handlePwdSubmit((vals) => pwdMutation.mutate(vals))}
                  className="max-w-lg space-y-4"
                >
                  <div className="space-y-1">
                    <Label htmlFor="pwd-current">{pCopy.currentPasswordLabel}</Label>
                    <Input id="pwd-current" type="password" {...registerPwd("currentPassword")} />
                    {pwdErrors.currentPassword && (
                      <p className="text-xs text-rose-600">{pwdErrors.currentPassword.message}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pwd-new">{pCopy.newPasswordLabel}</Label>
                    <Input id="pwd-new" type="password" {...registerPwd("newPassword")} />
                    {pwdErrors.newPassword && (
                      <p className="text-xs text-rose-600">{pwdErrors.newPassword.message}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pwd-confirm">{pCopy.confirmPasswordLabel}</Label>
                    <Input id="pwd-confirm" type="password" {...registerPwd("confirmPassword")} />
                    {pwdErrors.confirmPassword && (
                      <p className="text-xs text-rose-600">{pwdErrors.confirmPassword.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F5F7FB] p-3 text-xs sm:grid-cols-3">
                    {rules.map((r) => (
                      <span
                        key={r.label}
                        className={`flex items-center gap-1 font-medium ${
                          r.ok ? "text-[#1E9E4A]" : "text-slate-500"
                        }`}
                      >
                        <Check className="h-3 w-3 shrink-0" aria-hidden />
                        <span>{r.label}</span>
                      </span>
                    ))}
                  </div>

                  <Button
                    type="submit"
                    disabled={pwdMutation.isPending}
                    className="bg-[#1F2A6B] text-white hover:bg-[#162055]"
                  >
                    {pCopy.changeBtn}
                  </Button>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="mb-3 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#1E9E4A]" aria-hidden />
                  <h3 className="text-sm font-bold text-[#1F2A6B]">{pCopy.securityStatusTitle}</h3>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-3.5 text-xs">
                    <p className="font-bold text-[#1F2A6B]">Password Compliance</p>
                    <p className="mt-1 text-slate-600">
                      {user?.mustChangePassword
                        ? "Temporary password active — please update immediately."
                        : "Strong password verified and up to date."}
                    </p>
                    <div className="mt-2">
                      <StatusBadge
                        value={user?.mustChangePassword ? "PENDING" : "ACTIVE"}
                        label={user?.mustChangePassword ? "Change Required" : "Compliant"}
                        showDot
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-3.5 text-xs">
                    <p className="font-bold text-[#1F2A6B]">Access Control & API Protection</p>
                    <p className="mt-1 text-slate-600">
                      JWT role enforcement, brute-force rate limiting, and immutable audit logging
                      are active on this account.
                    </p>
                    <div className="mt-2">
                      <StatusBadge value="ACTIVE" label="Protected" showDot />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Activity History */}
          {activeTab === "activity" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-5 w-5 text-[#7C3AED]" aria-hidden />
                  <h2 className="text-base font-bold text-[#1F2A6B]">
                    {tabsCopy.activity || "Activity History"}
                  </h2>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">
                    Last Sign-in: {formatDateTime(user?.lastLoginAt)}
                  </span>
                  <Link
                    to="/admin/audit-logs"
                    className="text-xs font-semibold text-[#1F2A6B] hover:underline"
                  >
                    {ap.overview.viewAll}
                  </Link>
                </div>
              </div>

              {activityQuery.isLoading ? (
                <TableSkeleton rows={3} />
              ) : (activityQuery.data?.items || []).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">{ap.overview.noData}</p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 text-xs">
                  {(activityQuery.data?.items || []).map((log) => (
                    <li
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">{formatAuditSummary(log)}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatDateTime(log.createdAt)}
                          {log.ipAddress ? ` • IP: ${log.ipAddress}` : ""}
                        </p>
                      </div>
                      <StatusBadge
                        value={log.actorRole}
                        label={formatAuditActionLabel(log.action)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
