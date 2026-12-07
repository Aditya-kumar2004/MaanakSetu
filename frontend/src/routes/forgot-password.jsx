import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FieldError } from "@/components/common/FieldError";
import { IconField } from "@/components/common/IconField";
import { AuthFeatureStrip } from "@/components/layout/AuthFeatureStrip";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";
import { passwordStrength } from "@/lib/password";
import { resetPasswordWithOtp, sendForgotPasswordOtp } from "@/services/auth";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password – MaanakSetu" },
      {
        name: "description",
        content: "Reset your MaanakSetu account password securely with email OTP verification.",
      },
      { property: "og:title", content: "Forgot Password – MaanakSetu" },
      {
        property: "og:description",
        content: "Reset your MaanakSetu account password securely with email OTP verification.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPasswordPage,
});

const LEFT_BENEFIT_ICONS = [ShieldCheck, Zap, KeyRound];

const SPARKLE_POSITIONS = [
  { top: "-6px", left: "-18px", color: "bg-[#F58220]", size: "h-2.5 w-2.5", delay: "0s" },
  { top: "8px", right: "-22px", color: "bg-[#138A3D]", size: "h-2 w-2", delay: "0.25s" },
  { top: "-14px", right: "4px", color: "bg-[#082B70]", size: "h-2 w-2", delay: "0.45s" },
  { bottom: "6px", left: "-22px", color: "bg-[#138A3D]", size: "h-2 w-2", delay: "0.35s" },
  { bottom: "-10px", right: "-14px", color: "bg-[#F58220]", size: "h-2.5 w-2.5", delay: "0.15s" },
  { bottom: "-12px", left: "10px", color: "bg-[#082B70]", size: "h-1.5 w-1.5", delay: "0.55s" },
];

const resetDetailsSchema = z
  .object({
    email: z.string().trim().email("Enter a valid registered email address"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine(
        (p) => passwordStrength(p) >= 3,
        "Add upper and lower case letters, a number or a symbol",
      ),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

function formatCooldown(seconds) {
  const s = Math.max(0, seconds);
  return `00:${String(s).padStart(2, "0")}`;
}

function OtpDigitInputs({ value, onChange, disabled }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  function updateDigits(nextDigits) {
    onChange(nextDigits.join("").slice(0, 6));
  }

  function handleChange(index, raw) {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      updateDigits(next);
      return;
    }

    const next = [...digits];
    for (let offset = 0; offset < cleaned.length && index + offset < 6; offset += 1) {
      next[index + offset] = cleaned[offset];
    }
    updateDigits(next);

    const nextFocus = Math.min(5, index + cleaned.length);
    inputsRef.current[nextFocus]?.focus();
  }

  function handleKeyDown(index, e) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      const next = [...digits];
      next[index - 1] = "";
      updateDigits(next);
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handlePaste(index, e) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    e.preventDefault();
    handleChange(index, pasted);
  }

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-2.5" role="group" aria-label="6-digit OTP">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={6}
          disabled={disabled}
          aria-label={`OTP digit ${index + 1}`}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          className={`h-11 w-full rounded-xl border text-center font-mono text-lg font-bold transition-all focus:outline-none focus:ring-2 2xl:h-12 2xl:text-xl ${
            digit
              ? "border-[#138A3D]/55 bg-emerald-50/40 text-[#082B70] focus:border-[#138A3D] focus:ring-[#138A3D]/25"
              : "border-slate-300 bg-white text-[#082B70] focus:border-[#082B70] focus:ring-[#082B70]/25"
          }`}
        />
      ))}
    </div>
  );
}

function SuccessGreetingModal({ copy, userName, onGoToLogin }) {
  const [closing, setClosing] = useState(false);

  function triggerCloseThenNavigate() {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      onGoToLogin();
    }, 220);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="password-changed-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-xs"
    >
      <div
        className={`relative w-full max-w-md overflow-hidden rounded-2xl border border-emerald-200/80 bg-white p-6 text-center shadow-[0_28px_70px_rgba(6,27,89,0.32)] sm:p-7 ${
          closing ? "animate-modal-shrink-out" : "animate-modal-pop-in"
        }`}
      >
        <div className="tricolor-bar absolute inset-x-0 top-0 h-1.5" aria-hidden />

        <button
          type="button"
          onClick={triggerCloseThenNavigate}
          aria-label={copy.closeLabel}
          className="absolute right-3.5 top-3.5 grid h-8 w-8 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Sparkling emerald checkmark */}
        <div className="relative mx-auto mt-2 grid h-20 w-20 place-items-center">
          <span
            aria-hidden
            className="animate-badge-spark-ring absolute inset-0 rounded-full bg-emerald-400/35"
          />
          <span
            aria-hidden
            className="animate-badge-spark-ring absolute -inset-2 rounded-full border-2 border-emerald-300/60"
            style={{ animationDelay: "0.4s" }}
          />
          {SPARKLE_POSITIONS.map((sp, i) => (
            <span
              key={i}
              aria-hidden
              className={`animate-sparkle-twinkle absolute rounded-full ${sp.size} ${sp.color}`}
              style={{
                top: sp.top,
                bottom: sp.bottom,
                left: sp.left,
                right: sp.right,
                animationDelay: sp.delay,
              }}
            />
          ))}
          <Sparkles
            aria-hidden
            className="animate-sparkle-twinkle absolute -right-5 -top-3 h-5 w-5 text-[#F58220]"
          />
          <Sparkles
            aria-hidden
            className="animate-sparkle-twinkle absolute -left-5 top-1 h-4 w-4 text-[#138A3D]"
            style={{ animationDelay: "0.3s" }}
          />
          <div className="relative grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-[#16a34a] to-[#138A3D] text-white shadow-[0_10px_26px_rgba(19,138,61,0.42)] ring-4 ring-emerald-50">
            <Check className="h-8 w-8 stroke-[3]" aria-hidden />
          </div>
        </div>

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-[#138A3D]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          {copy.badge}
        </span>

        <h2
          id="password-changed-title"
          className="mt-3 text-xl font-extrabold tracking-tight text-[#082B70] sm:text-2xl"
        >
          {copy.title}
        </h2>

        <p className="mt-2 text-sm font-semibold text-emerald-700">
          {copy.greeting} {userName || copy.defaultName}!
        </p>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{copy.body}</p>

        <Button
          type="button"
          variant="success"
          onClick={triggerCloseThenNavigate}
          className="mt-5 h-10 w-full rounded-xl text-sm font-semibold shadow-[0_8px_20px_rgba(19,138,61,0.28)]"
        >
          {copy.cta}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

function ForgotPasswordPage() {
  const { t } = useSite();
  const navigate = useNavigate();
  const fp = t.forgotPasswordPage;

  const [step, setStep] = useState(0);
  const [submittedDetails, setSubmittedDetails] = useState(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [successInfo, setSuccessInfo] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resetDetailsSchema),
    mode: "onTouched",
    defaultValues: { email: "", newPassword: "", confirmPassword: "" },
  });

  const pw = watch("newPassword") || "";
  const pwRules = [
    { label: fp.pwChecklist[0], met: pw.length >= 8 },
    { label: fp.pwChecklist[1], met: /[A-Z]/.test(pw) },
    { label: fp.pwChecklist[2], met: /[a-z]/.test(pw) },
    { label: fp.pwChecklist[3], met: /\d/.test(pw) },
    { label: fp.pwChecklist[4], met: /[^A-Za-z0-9]/.test(pw) },
  ];

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function requestOtpForEmail(emailLower) {
    setSendingOtp(true);
    setOtpError("");
    try {
      const res = await sendForgotPasswordOtp({ email: emailLower });
      setCooldown(res.cooldownSeconds || 45);
      setOtpCode("");
      if (res.devPreviewOtp) {
        toast.info(`${fp.otpDevFallbackPrefix} ${res.devPreviewOtp}`, { duration: 12000 });
      } else {
        toast.success(fp.otpSentSuccess);
      }
      return true;
    } catch (err) {
      const msg = err.message || "Could not send OTP.";
      setOtpError(msg);
      toast.error(msg);
      return false;
    } finally {
      setSendingOtp(false);
    }
  }

  async function onSubmitDetails(formData) {
    const emailLower = formData.email.trim().toLowerCase();
    const ok = await requestOtpForEmail(emailLower);
    if (!ok) return;

    setSubmittedDetails({
      email: emailLower,
      newPassword: formData.newPassword,
    });
    setStep(1);
  }

  async function handleVerifyAndReset(e) {
    e.preventDefault();
    const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);
    if (cleanOtp.length !== 6) {
      setOtpError(fp.otpIncomplete);
      return;
    }
    if (!submittedDetails) return;

    setResetting(true);
    setOtpError("");
    try {
      const res = await resetPasswordWithOtp({
        email: submittedDetails.email,
        otp: cleanOtp,
        newPassword: submittedDetails.newPassword,
      });
      setSuccessInfo({ fullName: res.fullName || "" });
    } catch (err) {
      const msg = err.message || "Could not verify OTP. Please try again.";
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setResetting(false);
    }
  }

  return (
    <section
      aria-label={fp.heading}
      className="relative flex min-h-0 flex-1 flex-col justify-between overflow-x-hidden bg-[#EEF5FF] bg-[radial-gradient(circle_at_22%_35%,#ffffff_0%,#EEF5FF_55%,#dfecfd_100%)]"
    >
      <div className="mx-auto grid w-full flex-1 items-center gap-4 px-4 py-1 sm:px-6 lg:grid-cols-[1.14fr_430px] lg:gap-7 lg:px-10 lg:py-0.5 2xl:grid-cols-[1.2fr_470px] 2xl:gap-12 2xl:px-14 2xl:py-5">
        {/* Left side: heading, benefits, and generated OTP lock illustration */}
        <div className="flex flex-col justify-center">
          <div className="max-w-xl">
            <span className="tricolor-bar mb-1.5 inline-block h-1 w-10 rounded-full" aria-hidden />
            <h1 className="text-2xl font-extrabold tracking-tight text-[#082B70] lg:text-[1.95rem] lg:leading-none 2xl:text-[2.7rem]">
              {fp.heading}
            </h1>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-600 sm:text-sm">
              {fp.subtitle}
            </p>
          </div>

          <div className="mt-3 grid items-center gap-4 md:grid-cols-[235px_1fr] 2xl:mt-6 2xl:grid-cols-[270px_1fr] 2xl:gap-8">
            <ul className="space-y-2.5 2xl:space-y-4">
              {fp.leftBenefits.map(({ title, text }, idx) => {
                const Icon = LEFT_BENEFIT_ICONS[idx];
                return (
                  <li key={idx} className="flex items-start gap-2.5 2xl:gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-[#082B70] shadow-2xs ring-1 ring-[#082B70]/12 2xl:h-9 2xl:w-9 2xl:rounded-xl">
                      <Icon className="h-3.5 w-3.5 2xl:h-4 2xl:w-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#082B70] 2xl:text-sm">{title}</p>
                      <p className="text-[11px] leading-snug text-slate-600 2xl:text-xs">{text}</p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center justify-center lg:justify-start">
              <img
                src="/images/forgot-password-otp.png"
                alt="Secure email OTP verification envelope with green security padlock"
                width={890}
                height={665}
                fetchPriority="high"
                decoding="async"
                className="h-auto max-h-[185px] w-full max-w-[295px] select-none object-contain sm:max-h-[210px] lg:max-h-[230px] lg:max-w-[345px] 2xl:max-h-[340px] 2xl:max-w-[470px]"
              />
            </div>
          </div>
        </div>

        {/* Right side: forgot password stepper card */}
        <div className="mx-auto w-full max-w-[430px] rounded-2xl border border-[#082B70]/10 bg-white px-4 py-2 shadow-[0_14px_40px_rgba(8,43,112,0.12)] sm:px-5 sm:py-2.5 2xl:max-w-[470px] 2xl:p-5">
          <div className="text-center">
            <img
              src="/images/maanaksetu-logo.webp"
              alt="MaanakSetu logo"
              width={420}
              height={336}
              decoding="async"
              className="mx-auto h-5 w-auto 2xl:h-9"
            />
            <h2 className="mt-0.5 text-[15px] font-extrabold text-[#082B70] sm:text-base 2xl:mt-1 2xl:text-xl">
              {fp.cardTitle}
            </h2>
            <p className="text-[11px] leading-tight text-slate-500 2xl:text-xs">
              {fp.stepWord} {step + 1} {fp.ofWord} 2: {fp.steps[step].subtitle}
            </p>
          </div>

          {/* 2-step progress indicator */}
          <ol className="my-1.5 flex items-center 2xl:my-3.5" aria-label="Progress">
            {fp.steps.map((s, i) => (
              <li key={i} className="flex flex-1 items-center last:flex-none">
                <div className="flex items-center gap-2">
                  <span
                    aria-current={i === step ? "step" : undefined}
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold transition-colors ${
                      i < step || (successInfo && i === 1)
                        ? "bg-[#138A3D] text-white"
                        : i === step
                          ? "bg-[#082B70] text-white shadow-xs"
                          : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {i < step || (successInfo && i === 1) ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      i === step ? "text-[#082B70]" : "text-slate-500"
                    }`}
                  >
                    {s.name}
                  </span>
                </div>
                {i === 0 && (
                  <span
                    className={`mx-3 h-[2px] flex-1 rounded-full ${
                      step > 0 ? "bg-[#138A3D]" : "bg-slate-200"
                    }`}
                    aria-hidden
                  />
                )}
              </li>
            ))}
          </ol>

          {step === 0 && (
            <form
              onSubmit={handleSubmit(onSubmitDetails)}
              noValidate
              className="space-y-1.5 2xl:space-y-2.5"
            >
              <IconField
                id="fp-email"
                label={fp.emailLabel}
                icon={Mail}
                required
                type="email"
                autoComplete="email"
                placeholder={fp.emailPlaceholder}
                error={errors.email?.message}
                {...register("email", {
                  onChange: () => {
                    if (otpError) setOtpError("");
                  },
                })}
              />

              <IconField
                id="fp-new-password"
                label={fp.newPassLabel}
                icon={Lock}
                required
                isPassword
                autoComplete="new-password"
                placeholder={fp.newPassPlaceholder}
                error={errors.newPassword?.message}
                {...register("newPassword")}
              />

              <IconField
                id="fp-confirm-password"
                label={fp.confirmPassLabel}
                icon={Lock}
                required
                isPassword
                autoComplete="new-password"
                placeholder={fp.confirmPassPlaceholder}
                error={errors.confirmPassword?.message}
                {...register("confirmPassword")}
              />

              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/45 px-2.5 py-1.5 2xl:px-3 2xl:py-2">
                <p className="mb-0.5 flex items-center gap-1.5 text-[11px] font-bold text-[#082B70] 2xl:mb-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#138A3D]" aria-hidden />
                  {fp.pwChecklistTitle}
                </p>
                <ul className="grid grid-cols-1 gap-0.5 text-[10px] leading-tight sm:grid-cols-2 2xl:text-[11px]">
                  {pwRules.map(({ label, met }) => (
                    <li
                      key={label}
                      className={`flex items-center gap-1 ${
                        met ? "font-semibold text-[#138A3D]" : "text-slate-600"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3 w-3 shrink-0 ${met ? "text-[#138A3D]" : "text-slate-300"}`}
                        aria-hidden
                      />
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <FieldError message={otpError} />

              <Button
                type="submit"
                disabled={sendingOtp}
                className="h-8 w-full rounded-lg bg-[#082B70] text-xs font-semibold text-white shadow-sm hover:bg-[#051f54] sm:text-sm 2xl:h-10"
              >
                {sendingOtp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {sendingOtp ? fp.sendingOtpBtn : fp.sendOtpBtn}
              </Button>

              <div className="pt-0.5 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#082B70] hover:text-[#F58220] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                  {fp.backToLogin}
                </Link>
              </div>
            </form>
          )}

          {step === 1 && (
            <form onSubmit={handleVerifyAndReset} noValidate className="space-y-3">
              <div className="rounded-xl border border-slate-200/80 bg-[#f8faff] px-3 py-2.5 text-center">
                <p className="text-sm font-bold text-[#082B70]">{fp.otpHeading}</p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {fp.otpSentToPrefix}{" "}
                  <span className="font-semibold text-[#082B70]">{submittedDetails?.email}</span>
                </p>
              </div>

              <OtpDigitInputs
                value={otpCode}
                disabled={resetting}
                onChange={(nextVal) => {
                  setOtpCode(nextVal);
                  if (otpError) setOtpError("");
                }}
              />

              <FieldError message={otpError} />

              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-600">
                <span>{fp.otpNotReceived}</span>
                {cooldown > 0 ? (
                  <span className="font-semibold text-[#082B70]">
                    {fp.resendOtpIn} {formatCooldown(cooldown)}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={sendingOtp}
                    onClick={() => requestOtpForEmail(submittedDetails.email)}
                    className="inline-flex items-center gap-1 font-semibold text-[#082B70] hover:text-[#F58220] hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${sendingOtp ? "animate-spin" : ""}`} />
                    {fp.resendOtpBtn}
                  </button>
                )}
              </div>

              <Button
                type="submit"
                disabled={resetting || otpCode.length !== 6}
                className="h-9 w-full rounded-lg bg-[#082B70] text-xs font-semibold text-white shadow-sm hover:bg-[#051f54] sm:text-sm 2xl:h-10"
              >
                {resetting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                {resetting ? fp.updatingBtn : fp.verifyAndUpdateBtn}
              </Button>

              <div className="flex items-center justify-between pt-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep(0);
                    setOtpError("");
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#082B70]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                  {fp.editDetails}
                </button>
                <Link
                  to="/login"
                  className="font-semibold text-[#082B70] hover:text-[#F58220] hover:underline"
                >
                  {fp.backToLogin}
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      <AuthFeatureStrip />

      {successInfo && (
        <SuccessGreetingModal
          copy={fp.successModal}
          userName={successInfo.fullName}
          onGoToLogin={() => navigate({ to: "/login" })}
        />
      )}
    </section>
  );
}
