import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  QrCode,
  ShieldCheck,
  Store,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FieldError } from "@/components/common/FieldError";
import { IconField } from "@/components/common/IconField";
import { AuthFeatureStrip } from "@/components/layout/AuthFeatureStrip";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSite } from "@/i18n/useSite";
import { passwordStrength } from "@/lib/password";
import { registerBusiness, sendEmailOtp, verifyEmailOtp } from "@/services/auth";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Register Your Business – MaanakSetu" },
      {
        name: "description",
        content:
          "Register your business on MaanakSetu to verify weighing and measuring instruments online.",
      },
      { property: "og:title", content: "Register Your Business – MaanakSetu" },
      {
        property: "og:description",
        content: "Create a MaanakSetu business account in three simple steps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});

const states = [
  "Andhra Pradesh",
  "Bihar",
  "Delhi",
  "Gujarat",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
];
const bizTypes = [
  "Retail shop",
  "Wholesale trader",
  "Fuel station",
  "Jewellery / Bullion",
  "Weighbridge operator",
  "Manufacturer",
  "Repairer",
  "Other",
];

const schema = z
  .object({
    fullName: z.string().trim().min(3, "Enter your full name (at least 3 letters)"),
    email: z.string().trim().email("Enter a valid email address"),
    mobile: z
      .string()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number starting with 6–9"),
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .refine(
        (p) => passwordStrength(p) >= 3,
        "Add upper and lower case letters, a number or a symbol",
      ),
    confirm: z.string(),
    businessName: z.string().trim().min(2, "Enter the business name"),
    businessType: z.string().min(1, "Choose a business type"),
    gst: z
      .string()
      .trim()
      .optional()
      .refine(
        (v) => !v || /^[0-9A-Z]{10,15}$/i.test(v),
        "GST or licence number should be 10–15 letters/digits",
      ),
    address: z.string().trim().min(10, "Enter the full address (at least 10 characters)"),
    state: z.string().min(1, "Choose a state"),
    district: z.string().trim().min(2, "Enter the district"),
    pin: z.string().regex(/^[1-9]\d{5}$/, "PIN code must be 6 digits"),
    consent: z.boolean().refine((v) => v, "You must accept the terms and privacy policy"),
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

const stepFields = [
  ["fullName", "email", "mobile", "password", "confirm"],
  ["businessName", "businessType", "gst", "address", "state", "district", "pin"],
  ["consent"],
];

const REGISTER_DRAFT_KEY = "maanaksetu-register-draft";
const OTP_DRAFT_MAX_AGE_MS = 25 * 60 * 1000;
const DEFAULT_FORM_VALUES = {
  fullName: "",
  email: "",
  mobile: "",
  password: "",
  confirm: "",
  businessName: "",
  businessType: "",
  gst: "",
  address: "",
  state: "",
  district: "",
  pin: "",
  consent: false,
};

function loadRegisterDraft() {
  try {
    const raw = window.sessionStorage.getItem(REGISTER_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function clearRegisterDraft() {
  try {
    window.sessionStorage.removeItem(REGISTER_DRAFT_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

function LegalPreviewModal({ page, content, closeLabel, openNewTabLabel, onClose }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6 backdrop-blur-xs"
    >
      <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_28px_70px_rgba(6,27,89,0.3)] animate-modal-pop-in">
        <div className="tricolor-bar h-1.5 shrink-0" aria-hidden />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 id="legal-modal-title" className="text-lg font-extrabold text-[rgb(0,28,92)]">
              {content.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">{content.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-5 py-4 sm:px-6">
          {content.sections.map((sec) => (
            <article
              key={sec.heading}
              className="rounded-xl border border-slate-200/80 bg-[#f8fbff] p-4"
            >
              <h3 className="text-sm font-bold text-[#082B70]">{sec.heading}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{sec.body}</p>
            </article>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:px-6">
          <a
            href={`/info/${page}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
          >
            <span>{openNewTabLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
          <Button
            type="button"
            onClick={onClose}
            className="h-8 rounded-lg px-4 text-xs font-semibold"
          >
            {closeLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

function RegisterPage() {
  const { t } = useSite();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [legalModal, setLegalModal] = useState(null);
  const [otpTargetEmail, setOtpTargetEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [emailVerificationToken, setEmailVerificationToken] = useState("");
  const [otpVerifiedAt, setOtpVerifiedAt] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const draftHydratedRef = useRef(false);
  const lastSavedDraftRef = useRef("");

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const rp = t.registerPage;
  const allValues = watch();
  const watchedEmail = (allValues.email || "").trim().toLowerCase();
  const isEmailVerified = Boolean(emailVerificationToken) && otpTargetEmail === watchedEmail;
  const pw = allValues.password || "";
  const pwRules = [
    { label: rp.pwRules[0], met: pw.length >= 8 },
    { label: rp.pwRules[1], met: /[A-Z]/.test(pw) },
    { label: rp.pwRules[2], met: /[a-z]/.test(pw) },
    { label: rp.pwRules[3], met: /\d/.test(pw) },
    { label: rp.pwRules[4], met: /[^A-Za-z0-9]/.test(pw) },
  ];

  useEffect(() => {
    const draft = loadRegisterDraft();
    if (draft) {
      const savedValues = draft.values && typeof draft.values === "object" ? draft.values : {};
      reset({
        ...DEFAULT_FORM_VALUES,
        ...savedValues,
        password: "",
        confirm: "",
      });

      const restoredEmail = (savedValues.email || "").trim().toLowerCase();
      const hasFreshToken =
        Boolean(draft.emailVerificationToken) &&
        draft.otpTargetEmail === restoredEmail &&
        (!draft.otpVerifiedAt || Date.now() - draft.otpVerifiedAt < OTP_DRAFT_MAX_AGE_MS);

      if (hasFreshToken) {
        setOtpTargetEmail(draft.otpTargetEmail);
        setEmailVerificationToken(draft.emailVerificationToken);
        setOtpVerifiedAt(draft.otpVerifiedAt || Date.now());
      }

      // Passwords are never persisted to sessionStorage; if returning after leaving the page,
      // start at Step 0 so password fields are visible while keeping all other details and OTP badge.
      setStep(0);
    }
    draftHydratedRef.current = true;
  }, [reset]);

  useEffect(() => {
    if (!draftHydratedRef.current) return;
    const serialized = JSON.stringify({
      step,
      values: {
        fullName: allValues.fullName || "",
        email: allValues.email || "",
        mobile: allValues.mobile || "",
        businessName: allValues.businessName || "",
        businessType: allValues.businessType || "",
        gst: allValues.gst || "",
        address: allValues.address || "",
        state: allValues.state || "",
        district: allValues.district || "",
        pin: allValues.pin || "",
        consent: Boolean(allValues.consent),
      },
      otpTargetEmail,
      emailVerificationToken,
      otpVerifiedAt,
    });
    if (serialized === lastSavedDraftRef.current) return;
    lastSavedDraftRef.current = serialized;
    try {
      window.sessionStorage.setItem(REGISTER_DRAFT_KEY, serialized);
    } catch {
      // Ignore storage restrictions
    }
  }, [step, allValues, otpTargetEmail, emailVerificationToken, otpVerifiedAt]);

  function resetOtpState() {
    setOtpTargetEmail("");
    setOtpSent(false);
    setOtpCode("");
    setEmailVerificationToken("");
    setOtpVerifiedAt(0);
    setOtpError("");
    setOtpCooldown(0);
  }

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  async function handleSendOtp() {
    const emailValid = await trigger("email");
    if (!emailValid) return;

    const currentEmail = (getValues("email") || "").trim().toLowerCase();
    const fullName = (getValues("fullName") || "").trim();

    setSendingOtp(true);
    setOtpError("");
    try {
      const res = await sendEmailOtp({ email: currentEmail, fullName });
      setOtpTargetEmail(currentEmail);
      setOtpSent(true);
      setOtpCode("");
      setEmailVerificationToken("");
      setOtpCooldown(res.cooldownSeconds || 45);
      if (res.devPreviewOtp) {
        toast.info(`${rp.otpDevFallbackPrefix} ${res.devPreviewOtp}`, { duration: 12000 });
      } else {
        toast.success(rp.otpSentSuccess);
      }
    } catch (err) {
      const msg = err.message || "Could not send OTP.";
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);
    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpError(rp.otpInvalidInput);
      return;
    }

    const currentEmail = (getValues("email") || "").trim().toLowerCase();
    setVerifyingOtp(true);
    setOtpError("");
    try {
      const res = await verifyEmailOtp({ email: currentEmail, otp: cleanOtp });
      setOtpTargetEmail(currentEmail);
      setEmailVerificationToken(res.verificationToken);
      setOtpVerifiedAt(Date.now());
      setOtpError("");
      toast.success(rp.otpVerifiedSuccess);
    } catch (err) {
      const msg = err.message || "Invalid OTP.";
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function next() {
    const valid = await trigger(stepFields[step]);
    if (!valid) return;
    if (step === 0 && !isEmailVerified) {
      setOtpError(rp.verifyEmailRequired);
      toast.error(rp.verifyEmailRequired);
      return;
    }
    setStep((s) => s + 1);
  }
  function onInvalid(formErrors) {
    const errorKeys = Object.keys(formErrors);
    const badStep = stepFields.findIndex((fields) => fields.some((f) => errorKeys.includes(f)));
    if (badStep !== -1 && badStep !== step) {
      setStep(badStep);
    }
    const firstMsg = errorKeys.map((k) => formErrors[k]?.message).find(Boolean);
    if (firstMsg) toast.error(firstMsg);
  }

  async function onSubmit(d) {
    if (!isEmailVerified) {
      toast.error(rp.verifyEmailRequired);
      setStep(0);
      return;
    }
    try {
      const r = await registerBusiness({ ...d, emailVerificationToken });
      clearRegisterDraft();
      toast.success(
        r.reference ? `${rp.regSuccessRedirect} (${r.reference})` : rp.regSuccessRedirect,
        { duration: 6000 },
      );
      navigate({ to: "/login" });
    } catch (err) {
      toast.error(err.message || "Registration failed. Please try again.");
    }
  }

  const iconField = (id, label, icon, props = {}, required = true, registerOptions) => (
    <IconField
      id={id}
      label={label}
      icon={icon}
      required={required}
      labelClassName="text-foreground 2xl:text-sm"
      inputClassName="border-input"
      error={errors[id]?.message}
      {...props}
      {...register(id, registerOptions)}
    />
  );

  const selectCls =
    "h-8 w-full rounded-lg border border-input bg-white px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-navy/25 sm:text-sm 2xl:h-10";

  const v = getValues();

  return (
    <div
      className="relative flex flex-1 flex-col justify-between overflow-x-hidden bg-[#eaf2fd] bg-cover bg-[center_55%] bg-no-repeat min-h-0"
      style={{ backgroundImage: "url('/images/register-backdrop.jpg')" }}
    >
      <div className="mx-auto flex w-full max-w-[736px] flex-1 flex-col justify-center px-4 py-1 sm:px-5 2xl:max-w-[800px] 2xl:py-3">
        {/* Centered Portal Banner */}
        <div className="mb-1 text-center 2xl:mb-2.5">
          <p className="text-lg font-extrabold italic leading-tight tracking-tight text-[#082B70] drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] sm:text-xl 2xl:text-[1.85rem]">
            {t.brand}
          </p>
          <p className="text-[11px] font-semibold leading-tight text-[#082B70]/85 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] 2xl:text-sm">
            {rp.portalBadgeSub}
          </p>
        </div>

        <div className="rounded-2xl border border-white/85 bg-white/95 px-4 py-1.5 shadow-[0_18px_48px_rgba(8,43,112,0.14)] backdrop-blur-xs sm:px-5 sm:py-2 2xl:p-5">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1 2xl:pb-2.5">
            <div className="flex items-center gap-2.5 2xl:gap-3">
              <img
                src="/images/maanaksetu-logo.webp"
                alt="MaanakSetu logo"
                width={420}
                height={336}
                decoding="async"
                className="h-6 w-auto 2xl:h-9"
              />
              <div>
                <h1 className="text-[15px] font-extrabold leading-tight text-[rgb(0,28,92)] sm:text-base 2xl:text-xl">
                  {rp.cardTitle}
                </h1>
                <p className="text-[11px] font-medium text-slate-500 2xl:text-xs">
                  {rp.stepWord} {step + 1} {rp.ofWord} 3: {rp.steps[step].subtitle}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 2xl:text-xs">
              {rp.alreadyRegistered}{" "}
              <Link to="/login" className="font-semibold text-[rgb(0,28,92)] hover:underline">
                {t.login}
              </Link>
            </p>
          </div>

          {/* 3-Step Progress Stepper */}
          <ol className="my-1 flex items-center 2xl:my-3" aria-label="Progress">
            {rp.steps.map((s, i) => (
              <li key={i} className="flex flex-1 items-center last:flex-none">
                <div className="flex items-center gap-2 2xl:gap-2.5">
                  <span
                    aria-current={i === step ? "step" : undefined}
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold transition-colors 2xl:h-7 2xl:w-7 2xl:text-xs ${
                      i < step
                        ? "bg-success text-white"
                        : i === step
                          ? "bg-[rgb(0,28,92)] text-white shadow-sm"
                          : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {i < step ? <Check className="h-3.5 w-3.5 2xl:h-4 2xl:w-4" /> : i + 1}
                  </span>
                  <span
                    className={`hidden text-xs font-semibold sm:inline 2xl:text-sm ${
                      i === step ? "text-[rgb(0,28,92)]" : "text-slate-500"
                    }`}
                  >
                    {s.name}
                  </span>
                </div>
                {i < 2 && (
                  <span
                    className={`mx-3 h-[2px] flex-1 rounded-full ${
                      i < step ? "bg-success" : "bg-slate-200"
                    }`}
                    aria-hidden
                  />
                )}
              </li>
            ))}
          </ol>

          <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
            {step === 0 && (
              <div className="grid gap-x-3 gap-y-1.5 sm:grid-cols-2 2xl:gap-3">
                {iconField("fullName", rp.fullNameLabel, User, {
                  placeholder: rp.fullNamePlaceholder,
                  autoComplete: "name",
                })}
                {iconField(
                  "email",
                  rp.emailLabel,
                  Mail,
                  {
                    type: "email",
                    placeholder: rp.emailPlaceholder,
                    autoComplete: "email",
                    rightButton: isEmailVerified ? (
                      <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 2xl:h-10 2xl:px-3">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        {rp.emailVerifiedBadge}
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={sendingOtp || otpCooldown > 0}
                        className="h-8 shrink-0 rounded-lg border-[rgb(0,28,92)]/30 bg-white px-3 text-xs font-semibold text-[rgb(0,28,92)] hover:bg-blue-50 2xl:h-10 2xl:px-4"
                        onClick={handleSendOtp}
                      >
                        {sendingOtp && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {sendingOtp
                          ? rp.sendingOtp
                          : otpCooldown > 0
                            ? `${rp.resendOtp} (${otpCooldown}s)`
                            : otpSent
                              ? rp.resendOtp
                              : rp.sendOtp}
                      </Button>
                    ),
                  },
                  true,
                  {
                    onChange: (e) => {
                      const nextEmail = (e.target.value || "").trim().toLowerCase();
                      if (otpTargetEmail && nextEmail !== otpTargetEmail) {
                        resetOtpState();
                      }
                    },
                  },
                )}

                {(otpSent || otpError) && !isEmailVerified && (
                  <div
                    className={`sm:col-span-2 rounded-lg border px-2.5 py-1.5 shadow-2xs ${
                      otpError
                        ? "border-red-200 bg-red-50/40"
                        : "border-emerald-200 bg-emerald-50/40"
                    }`}
                  >
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                      <Label
                        htmlFor="email-otp-input"
                        className="flex items-center gap-1.5 text-[11px] font-semibold text-[rgb(0,28,92)] 2xl:text-xs"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[rgb(0,28,92)]" aria-hidden />
                        {rp.emailOtpLabel}
                      </Label>
                      {otpSent && (
                        <div className="flex items-center gap-2">
                          <Input
                            id="email-otp-input"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => {
                              setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                              if (otpError) setOtpError("");
                            }}
                            placeholder={rp.emailOtpPlaceholder}
                            className="h-7 w-40 rounded-lg border-slate-200 bg-white text-center font-mono text-xs tracking-widest placeholder:font-sans placeholder:tracking-normal sm:w-48 2xl:h-9"
                          />
                          <Button
                            type="button"
                            variant="saffron"
                            disabled={verifyingOtp || otpCode.length !== 6}
                            onClick={handleVerifyOtp}
                            className="h-7 shrink-0 rounded-lg px-3 text-xs font-semibold 2xl:h-9"
                          >
                            {verifyingOtp && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            {verifyingOtp ? rp.verifyingOtp : rp.verifyOtp}
                          </Button>
                        </div>
                      )}
                    </div>
                    {otpSent && !otpError && (
                      <p
                        role="status"
                        className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 2xl:text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        <span>{rp.otpSentNotice}</span>
                      </p>
                    )}
                    <FieldError message={otpError} />
                  </div>
                )}

                {iconField("mobile", rp.mobileLabel, Phone, {
                  inputMode: "numeric",
                  maxLength: 10,
                  placeholder: rp.mobilePlaceholder,
                })}

                {iconField("password", rp.passLabel, Lock, {
                  isPassword: true,
                  placeholder: rp.passPlaceholder,
                  autoComplete: "new-password",
                })}

                {iconField("confirm", rp.confirmLabel, Lock, {
                  isPassword: true,
                  placeholder: rp.confirmPlaceholder,
                  autoComplete: "new-password",
                })}

                <div className="self-end rounded-lg border border-slate-200/80 bg-[#f8faff] px-2.5 py-1.5">
                  <p className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-[rgb(0,28,92)] 2xl:text-[11px]">
                    <ShieldCheck className="h-3 w-3 text-success" aria-hidden />
                    {rp.pwRuleTitle}
                  </p>
                  <ul className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] leading-tight 2xl:text-[11px]">
                    {pwRules.map(({ label, met }) => (
                      <li
                        key={label}
                        className={`flex items-center gap-1 whitespace-nowrap ${met ? "font-medium text-success" : "text-slate-600"}`}
                      >
                        <CheckCircle2
                          className={`h-2.5 w-2.5 shrink-0 ${met ? "text-success" : "text-slate-300"}`}
                          aria-hidden
                        />
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="grid gap-x-3 gap-y-1.5 sm:grid-cols-2 2xl:gap-3">
                {iconField("businessName", rp.bizNameLabel, Building2, {
                  placeholder: rp.bizNamePlaceholder,
                })}

                <div className="space-y-0.5 2xl:space-y-1">
                  <Label
                    htmlFor="businessType"
                    className="text-[11px] font-semibold text-foreground 2xl:text-sm"
                  >
                    {rp.bizTypeLabel} <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id="businessType"
                    className={selectCls}
                    aria-invalid={!!errors.businessType}
                    {...register("businessType")}
                  >
                    <option value="">{rp.selectPlaceholder}</option>
                    {bizTypes.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                  <FieldError message={errors.businessType?.message} />
                </div>

                {iconField(
                  "gst",
                  rp.gstLabel,
                  ClipboardCheck,
                  { placeholder: rp.gstPlaceholder },
                  false,
                )}

                {iconField("pin", rp.pinLabel, QrCode, {
                  inputMode: "numeric",
                  maxLength: 6,
                  placeholder: rp.pinPlaceholder,
                })}

                <div className="space-y-0.5 2xl:space-y-1">
                  <Label
                    htmlFor="state"
                    className="text-[11px] font-semibold text-foreground 2xl:text-sm"
                  >
                    {rp.stateLabel} <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id="state"
                    className={selectCls}
                    aria-invalid={!!errors.state}
                    {...register("state")}
                  >
                    <option value="">{rp.selectPlaceholder}</option>
                    {states.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <FieldError message={errors.state?.message} />
                </div>

                {iconField("district", rp.districtLabel, Store, {
                  placeholder: rp.districtPlaceholder,
                })}

                <div className="space-y-0.5 sm:col-span-2 2xl:space-y-1">
                  <Label
                    htmlFor="address"
                    className="text-[11px] font-semibold text-foreground 2xl:text-sm"
                  >
                    {rp.addressLabel} <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="address"
                    rows={2}
                    placeholder={rp.addressPlaceholder}
                    className="min-h-[48px] resize-none rounded-lg bg-white text-xs sm:text-sm 2xl:min-h-[72px]"
                    aria-invalid={!!errors.address}
                    {...register("address")}
                  />
                  <FieldError message={errors.address?.message} />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[rgb(0,28,92)]" aria-hidden />
                  <div>
                    <h2 className="text-xs font-bold text-[rgb(0,28,92)] sm:text-sm">
                      {rp.reviewTitle}
                    </h2>
                    <p className="text-[11px] text-slate-500">{rp.reviewSub}</p>
                  </div>
                </div>
                <dl className="grid gap-x-4 gap-y-1.5 rounded-xl border border-slate-200 bg-[#f8faff] px-3.5 py-2.5 text-xs sm:grid-cols-3 2xl:gap-y-2.5 2xl:p-4 2xl:text-sm">
                  {[
                    [rp.reviewLabels[0], v.fullName],
                    [rp.reviewLabels[1], v.email],
                    [rp.reviewLabels[2], v.mobile],
                    [rp.reviewLabels[3], v.businessName],
                    [rp.reviewLabels[4], v.businessType],
                    [rp.reviewLabels[5], v.gst || "—"],
                    [rp.reviewLabels[6], v.address, true],
                    [rp.reviewLabels[7], `${v.district}, ${v.state}`],
                    [rp.reviewLabels[8], v.pin],
                  ].map(([k, val, wide]) => (
                    <div key={k} className={wide ? "sm:col-span-2" : undefined}>
                      <dt className="text-[11px] text-slate-500">{k}</dt>
                      <dd className="font-semibold text-[rgb(0,28,92)] break-words">{val}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <div className="mt-1.5 space-y-0.5 2xl:mt-3.5">
              <label className="flex items-start gap-2 text-xs text-slate-700 2xl:text-sm">
                <Checkbox
                  className="mt-0.5"
                  checked={watch("consent")}
                  onCheckedChange={(c) => setValue("consent", c === true, { shouldValidate: true })}
                  aria-invalid={!!errors.consent}
                />
                <span>
                  {rp.consentPrefix}{" "}
                  <button
                    type="button"
                    onClick={() => setLegalModal("terms")}
                    className="font-medium text-blue-600 underline hover:text-blue-800"
                  >
                    {t.footer.terms}
                  </button>{" "}
                  {rp.consentAnd}{" "}
                  <button
                    type="button"
                    onClick={() => setLegalModal("privacy")}
                    className="font-medium text-blue-600 underline hover:text-blue-800"
                  >
                    {t.footer.privacy}
                  </button>{" "}
                  {rp.consentSuffix} <span className="text-destructive">*</span>
                </span>
              </label>
              <FieldError message={errors.consent?.message} />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-3 2xl:mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => s - 1)}
                disabled={step === 0}
                className="h-8 rounded-lg px-4 text-xs sm:text-sm 2xl:h-10 2xl:px-5"
              >
                <ArrowLeft className="h-3.5 w-3.5 2xl:h-4 2xl:w-4" aria-hidden />
                {t.back}
              </Button>
              <p className="hidden items-center gap-1 text-[11px] text-slate-500 md:flex">
                <Info className="h-3 w-3 shrink-0 text-saffron" aria-hidden />
                <span>{rp.officerNote}</span>
              </p>
              {step < 2 ? (
                <Button
                  type="button"
                  onClick={next}
                  className="h-8 rounded-lg bg-[rgb(0,28,92)] px-5 text-xs font-semibold text-white hover:bg-[rgb(0,28,92)]/90 sm:text-sm 2xl:h-10 2xl:px-6"
                >
                  {t.next}
                  <ArrowRight className="h-3.5 w-3.5 2xl:h-4 2xl:w-4" aria-hidden />
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="success"
                  disabled={isSubmitting}
                  className="h-8 rounded-lg px-5 text-xs font-semibold sm:text-sm 2xl:h-10 2xl:px-6"
                >
                  {isSubmitting && <Loader2 className="animate-spin" />}
                  {t.submit}
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>
      <AuthFeatureStrip />
      {legalModal && (
        <LegalPreviewModal
          page={legalModal}
          content={t.subpages.legal[legalModal] ?? t.subpages.legal.terms}
          closeLabel={rp.legalCloseBtn}
          openNewTabLabel={rp.legalOpenNewTab}
          onClose={() => setLegalModal(null)}
        />
      )}
    </div>
  );
}
