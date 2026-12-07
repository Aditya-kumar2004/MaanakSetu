import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  KeyRound,
  Loader2,
  MessageSquare,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FieldError } from "@/components/common/FieldError";
import {
  About,
  HowItWorks,
  QrSecurity,
  Services,
  Stats,
  WhoUses,
} from "@/components/sections/Content";
import { FaqSection } from "@/components/sections/FaqSection";
import { VerifyStrip } from "@/components/sections/VerifyStrip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSite } from "@/i18n/useSite";
import { getStoredAuth } from "@/services/auth";
import { sendGrievanceOtp, submitGrievance, verifyGrievanceOtp } from "@/services/grievance";

function PageBreadcrumb({ title, subtitle }) {
  const { t } = useSite();
  return (
    <div className="border-b border-slate-200/80 bg-[linear-gradient(90deg,#f8fbff_0%,#ffffff_55%,#f4f8ff_100%)]">
      <div className="mx-auto w-full px-4 py-5 sm:px-6 lg:px-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link to="/" className="font-medium transition hover:text-[#082B70]">
            {t.homeLabel}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden />
          <span className="font-semibold text-[#082B70]">{title}</span>
        </nav>
        {subtitle && (
          <div className="mt-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#082B70] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">{subtitle}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function AboutInfoPage() {
  const { t } = useSite();
  return (
    <div className="bg-surface">
      <PageBreadcrumb title={t.subpages.about.title} subtitle={t.subpages.about.subtitle} />
      <About />
      <WhoUses />
      <Stats />
    </div>
  );
}

export function ServicesInfoPage() {
  const { t } = useSite();
  return (
    <div className="bg-surface">
      <PageBreadcrumb title={t.subpages.services.title} subtitle={t.subpages.services.subtitle} />
      <Services />
      <WhoUses />
    </div>
  );
}

export function HowItWorksInfoPage() {
  const { t } = useSite();
  return (
    <div className="bg-surface">
      <PageBreadcrumb
        title={t.subpages.howItWorks.title}
        subtitle={t.subpages.howItWorks.subtitle}
      />
      <HowItWorks />
      <QrSecurity />
    </div>
  );
}

export function VerifyInfoPage() {
  const { t } = useSite();
  return (
    <div className="bg-surface">
      <PageBreadcrumb title={t.subpages.verify.title} subtitle={t.subpages.verify.subtitle} />
      <VerifyStrip />
      <QrSecurity />
    </div>
  );
}

const HELP_ROUTES = [
  { icon: FileCheck2, to: "/register" },
  { icon: Scale, to: "/login" },
  { icon: ShieldCheck, to: "/info/$page", params: { page: "verify" } },
];

export function HelpInfoPage() {
  const { t } = useSite();
  return (
    <div className="bg-surface">
      <PageBreadcrumb title={t.subpages.help.title} subtitle={t.subpages.help.subtitle} />
      <section className="mx-auto grid w-full gap-5 px-4 pt-8 sm:grid-cols-3 sm:px-6 lg:px-10">
        {t.subpages.help.guides.map(({ title, text, cta }, idx) => {
          const { icon: Icon, to, params } = HELP_ROUTES[idx];
          return (
            <article
              key={idx}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs"
            >
              <div>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#eaf2ff] text-[#082B70]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <h2 className="mt-4 text-base font-bold text-[#082B70]">{title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
              </div>
              <Link
                to={to}
                params={params}
                className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#F58220] hover:underline"
              >
                <span>{cta}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </article>
          );
        })}
      </section>
      <FaqSection />
    </div>
  );
}

export function GrievancePage() {
  const { t } = useSite();
  const grv = t.subpages.grievance;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [certId, setCertId] = useState("");
  const [categoryIdx, setCategoryIdx] = useState(0);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  const [accountEmail, setAccountEmail] = useState("");
  const [hasAuthToken, setHasAuthToken] = useState(false);
  const [otpTargetEmail, setOtpTargetEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [emailVerificationToken, setEmailVerificationToken] = useState("");
  const [otpError, setOtpError] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    const { token, user } = getStoredAuth();
    if (!user) return;
    if (token && user.email) {
      setHasAuthToken(true);
      setAccountEmail(user.email.trim().toLowerCase());
    }
    if (user.fullName) setName((prev) => prev || user.fullName);
    if (user.email) setEmail((prev) => prev || user.email);
    if (user.mobile) setMobile((prev) => prev || user.mobile);
  }, []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  const normalizedEmail = email.trim().toLowerCase();
  const isAccountVerified =
    hasAuthToken && Boolean(accountEmail) && normalizedEmail === accountEmail;
  const isOtpVerified = Boolean(emailVerificationToken) && otpTargetEmail === normalizedEmail;
  const isEmailVerified = isAccountVerified || isOtpVerified;

  function resetOtpState() {
    setOtpTargetEmail("");
    setOtpSent(false);
    setOtpCode("");
    setEmailVerificationToken("");
    setOtpError("");
    setOtpCooldown(0);
  }

  async function handleSendOtp() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setOtpError(grv.validationError);
      toast.error(grv.validationError);
      return;
    }

    setSendingOtp(true);
    setOtpError("");
    try {
      const res = await sendGrievanceOtp({
        email: normalizedEmail,
        fullName: name.trim(),
      });
      setOtpTargetEmail(normalizedEmail);
      setOtpSent(true);
      setOtpCode("");
      setEmailVerificationToken("");
      setOtpCooldown(res.cooldownSeconds || 45);
      if (res.devPreviewOtp) {
        toast.info(`${grv.otpDevFallbackPrefix} ${res.devPreviewOtp}`, { duration: 12000 });
      } else {
        toast.success(grv.otpSentSuccess);
      }
    } catch (err) {
      const msg = err?.message || grv.sendError;
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);
    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpError(grv.otpInvalidInput);
      return;
    }

    setVerifyingOtp(true);
    setOtpError("");
    try {
      const res = await verifyGrievanceOtp({ email: normalizedEmail, otp: cleanOtp });
      setOtpTargetEmail(normalizedEmail);
      setEmailVerificationToken(res.verificationToken);
      setOtpError("");
      toast.success(grv.otpVerifiedSuccess);
    } catch (err) {
      const msg = err?.message || "Invalid OTP.";
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError("");
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMobile = mobile.trim();
    const cleanDetails = details.trim();

    if (cleanName.length < 2 || !/^\S+@\S+\.\S+$/.test(cleanEmail) || cleanDetails.length < 10) {
      setSubmitError(grv.validationError);
      toast.error(grv.validationError);
      return;
    }

    if (cleanMobile && !/^[6-9]\d{9}$/.test(cleanMobile)) {
      setSubmitError(grv.mobileError);
      toast.error(grv.mobileError);
      return;
    }

    if (!isEmailVerified) {
      setOtpError(grv.verifyEmailRequired);
      setSubmitError(grv.verifyEmailRequired);
      toast.error(grv.verifyEmailRequired);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitGrievance({
        fullName: cleanName,
        email: cleanEmail,
        mobile: cleanMobile,
        certificateId: certId.trim(),
        category: grv.categories[categoryIdx] ?? grv.categories[0],
        message: cleanDetails,
        emailVerificationToken: isAccountVerified ? "" : emailVerificationToken,
      });
      setSubmittedRef(res.reference);
      toast.success(`${grv.recordedPrefix} ${res.reference}`);
      setCertId("");
      setDetails("");
      if (!isAccountVerified) {
        resetOtpState();
      }
    } catch (err) {
      const msg = err?.message || grv.sendError;
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-surface pb-14">
      <PageBreadcrumb title={grv.title} subtitle={grv.subtitle} />
      <div className="mx-auto mt-8 grid w-full gap-8 px-4 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:px-10">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#082B70]">{grv.formTitle}</h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#082B70]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#138A3D]" aria-hidden />
              {isAccountVerified ? grv.accountVerifiedBadge : grv.emailOtpLabel}
            </span>
          </div>

          <p className="rounded-lg border border-slate-200/80 bg-[#f8fbff] px-3 py-2 text-xs text-slate-600">
            {isAccountVerified ? grv.securityNoteAccount : grv.securityNoteGuest}
          </p>

          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {submitError}
            </p>
          )}

          {submittedRef && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <div>
                <p className="font-bold">
                  {grv.refTitle} <span className="font-mono text-[#082B70]">{submittedRef}</span>
                </p>
                <p className="text-xs">{grv.refSub}</p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="grv-name">
                {grv.nameLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="grv-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={grv.namePlaceholder}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="grv-email">
                {grv.emailLabel} <span className="text-destructive">*</span>
              </Label>
              <div className="flex gap-2">
                <Input
                  id="grv-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    const next = e.target.value;
                    setEmail(next);
                    if (otpTargetEmail && next.trim().toLowerCase() !== otpTargetEmail) {
                      resetOtpState();
                    }
                  }}
                  placeholder={grv.emailPlaceholder}
                  required
                />
                {isEmailVerified ? (
                  <span className="inline-flex h-10 shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                    {isAccountVerified ? grv.accountVerifiedBadge : grv.emailVerifiedBadge}
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={sendingOtp || otpCooldown > 0}
                    onClick={handleSendOtp}
                    className="h-10 shrink-0 border-[#082B70]/30 text-xs font-semibold text-[#082B70] hover:bg-blue-50"
                  >
                    {sendingOtp && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {sendingOtp
                      ? grv.sendingOtp
                      : otpCooldown > 0
                        ? `${grv.resendOtp} (${otpCooldown}s)`
                        : otpSent
                          ? grv.resendOtp
                          : grv.sendOtp}
                  </Button>
                )}
              </div>
            </div>

            {(otpSent || otpError) && !isEmailVerified && (
              <div
                className={`sm:col-span-2 rounded-lg border px-3 py-2.5 shadow-2xs ${
                  otpError ? "border-red-200 bg-red-50/40" : "border-emerald-200 bg-emerald-50/40"
                }`}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <Label
                    htmlFor="grievance-otp-input"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#082B70]"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#082B70]" aria-hidden />
                    {grv.emailOtpLabel}
                  </Label>
                  {otpSent && (
                    <div className="flex items-center gap-2">
                      <Input
                        id="grievance-otp-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => {
                          setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                          if (otpError) setOtpError("");
                        }}
                        placeholder={grv.emailOtpPlaceholder}
                        className="h-8 w-40 bg-white text-center font-mono text-xs tracking-widest placeholder:font-sans placeholder:tracking-normal sm:w-44"
                      />
                      <Button
                        type="button"
                        variant="saffron"
                        disabled={verifyingOtp || otpCode.length !== 6}
                        onClick={handleVerifyOtp}
                        className="h-8 shrink-0 px-3 text-xs font-semibold"
                      >
                        {verifyingOtp && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {verifyingOtp ? grv.verifyingOtp : grv.verifyOtp}
                      </Button>
                    </div>
                  )}
                </div>
                {otpSent && !otpError && (
                  <p
                    role="status"
                    className="mt-1 flex items-center gap-1.5 text-xs font-medium text-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span>{grv.otpSentNotice}</span>
                  </p>
                )}
                <FieldError message={otpError} />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="grv-mobile">{grv.mobileLabel}</Label>
              <Input
                id="grv-mobile"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder={grv.mobilePlaceholder}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="grv-cert">{grv.certLabel}</Label>
              <Input
                id="grv-cert"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder={grv.certPlaceholder}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="grv-cat">{grv.categoryLabel}</Label>
            <select
              id="grv-cat"
              value={categoryIdx}
              onChange={(e) => setCategoryIdx(Number(e.target.value))}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {grv.categories.map((cat, idx) => (
                <option key={idx} value={idx}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="grv-details">
              {grv.detailsLabel} <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="grv-details"
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={grv.detailsPlaceholder}
              required
            />
          </div>

          <Button type="submit" variant="saffron" disabled={submitting} className="gap-2">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Send className="h-4 w-4" aria-hidden />
            )}
            <span>{submitting ? grv.submittingBtn : grv.submitBtn}</span>
          </Button>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-[#f8fbff] p-6">
            <h2 className="text-base font-bold text-[#082B70]">{grv.escalationTitle}</h2>
            <ul className="mt-4 space-y-4">
              {grv.levels.map((item) => (
                <li
                  key={item.level}
                  className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs"
                >
                  <p className="text-sm font-bold text-[#082B70]">{item.level}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#138A3D]">
                    <Clock className="h-3.5 w-3.5" aria-hidden />
                    {item.sla}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.detail}</p>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to="/contact">{grv.openHelpdesk}</Link>
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function LegalInfoPage({ page }) {
  const { t } = useSite();
  const content = t.subpages.legal[page] ?? t.subpages.legal.terms;
  return (
    <div className="bg-surface pb-14">
      <PageBreadcrumb title={content.title} subtitle={content.subtitle} />
      <div className="mx-auto mt-8 w-full max-w-4xl space-y-4 px-4 sm:px-6 lg:px-10">
        {content.sections.map((sec) => (
          <article
            key={sec.heading}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
          >
            <h2 className="text-base font-bold text-[#082B70]">{sec.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{sec.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function FeedbackPage() {
  const { t } = useSite();
  const fb = t.subpages.feedback;
  const [topicIdx, setTopicIdx] = useState(0);
  const [ratingIdx, setRatingIdx] = useState(0);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);

  function handleFeedbackSubmit(e) {
    e.preventDefault();
    if (comment.trim().length < 5) {
      toast.error(fb.validationError);
      return;
    }
    setSent(true);
    setComment("");
    toast.success(fb.sentToast);
  }

  return (
    <div className="bg-surface pb-14">
      <PageBreadcrumb title={fb.title} subtitle={fb.subtitle} />
      <div className="mx-auto mt-8 w-full max-w-2xl px-4 sm:px-6">
        <form
          onSubmit={handleFeedbackSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
        >
          <div className="flex items-center gap-2 text-[#082B70]">
            <Sparkles className="h-5 w-5 text-[#F58220]" aria-hidden />
            <h2 className="text-lg font-bold">{fb.heading}</h2>
          </div>

          {sent && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              {fb.sentMsg}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fb-topic">{fb.topicLabel}</Label>
              <select
                id="fb-topic"
                value={topicIdx}
                onChange={(e) => setTopicIdx(Number(e.target.value))}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {fb.topics.map((topic, idx) => (
                  <option key={idx} value={idx}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fb-rating">{fb.ratingLabel}</Label>
              <select
                id="fb-rating"
                value={ratingIdx}
                onChange={(e) => setRatingIdx(Number(e.target.value))}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {fb.ratings.map((rate, idx) => (
                  <option key={idx} value={idx}>
                    {rate}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fb-comment">{fb.commentLabel}</Label>
            <Textarea
              id="fb-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={fb.commentPlaceholder}
              required
            />
          </div>

          <Button type="submit" variant="saffron" className="gap-2">
            <MessageSquare className="h-4 w-4" aria-hidden />
            <span>{fb.submitBtn}</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
