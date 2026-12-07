import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  Headset,
  List,
  Loader2,
  Mail,
  MapPin,
  MessageSquareMore,
  Pencil,
  Phone,
  Send,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FieldError } from "@/components/common/FieldError";
import { IconField } from "@/components/common/IconField";
import { AuthFeatureStrip } from "@/components/layout/AuthFeatureStrip";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSite } from "@/i18n/useSite";
import { getStoredAuth } from "@/services/auth";
import { submitContactMessage } from "@/services/contact";

const contactSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid email address"),
  mobile: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[6-9]\d{9}$/.test(val),
      "Enter a valid 10-digit mobile number",
    ),
  subject: z.string().min(1, "Please select a subject"),
  message: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters")
    .max(500, "Message cannot exceed 500 characters"),
});

export function ContactPage() {
  const { t } = useSite();
  const cp = t.contactPage;
  const [receipt, setReceipt] = useState(null);
  const [submitError, setSubmitError] = useState("");

  const supportLinks = [
    { label: cp.viewFaqs, page: "faq", icon: FileText },
    { label: cp.raiseGrievance, page: "grievance", icon: MessageSquareMore },
  ];

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      fullName: "",
      email: "",
      mobile: "",
      subject: "",
      message: "",
    },
  });

  useEffect(() => {
    const { user } = getStoredAuth();
    if (!user) return;
    if (user.fullName && !getValues("fullName")) setValue("fullName", user.fullName);
    if (user.email && !getValues("email")) setValue("email", user.email);
    if (user.mobile && !getValues("mobile")) setValue("mobile", user.mobile);
  }, [getValues, setValue]);

  const messageText = watch("message") || "";

  async function onSubmit(values) {
    setSubmitError("");
    try {
      const response = await submitContactMessage(values);
      setReceipt(response);
      toast.success(`${cp.refIdLabel} ${response.reference}`);
      reset();
    } catch (err) {
      const msg = err?.message || cp.sendError;
      setSubmitError(msg);
      toast.error(msg);
    }
  }

  return (
    <div className="flex flex-col justify-between bg-[#EEF5FF] bg-[linear-gradient(180deg,#eef5ff_0%,#f5f9ff_100%)] lg:min-h-[calc(100dvh-6.9rem)]">
      {/* Top hero banner */}
      <section
        aria-label={cp.title}
        className="relative overflow-hidden border-b border-blue-200/60 bg-[linear-gradient(125deg,#e9f2fe_0%,#f7faff_52%,#e4effe_100%)]"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 top-0 h-full w-1/2 bg-[radial-gradient(ellipse_at_70%_50%,rgba(245,130,32,0.08),transparent_65%)]"
        />
        <div className="mx-auto grid w-full items-center gap-3 px-4 py-3 sm:px-6 md:grid-cols-[1.05fr_1fr] md:py-2.5 lg:px-10 2xl:gap-8 2xl:py-6">
          <div className="max-w-xl">
            <span className="tricolor-bar mb-1.5 inline-block h-1 w-10 rounded-full" aria-hidden />
            <h1 className="text-2xl font-extrabold tracking-tight text-[#082B70] sm:text-[1.75rem] lg:leading-tight 2xl:text-[2.25rem]">
              {cp.title}
            </h1>
            <p className="mt-0.5 text-sm font-semibold text-[#082B70]/85 sm:text-base 2xl:text-lg">
              {cp.subtitle}
            </p>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-600 2xl:mt-1.5 2xl:text-sm">
              {cp.intro}
            </p>
          </div>

          <div className="flex items-center justify-center md:justify-end">
            <img
              src="/images/maanaksetu-contact-illustration.png"
              alt="Customer support headset, chat bubble, envelope, phone and Indian tricolour ribbon"
              width={1024}
              height={512}
              fetchPriority="high"
              decoding="async"
              className="h-28 w-auto max-w-full select-none object-contain sm:h-32 lg:h-[138px] 2xl:h-[230px]"
            />
          </div>
        </div>
      </section>

      {/* Main two-column section: Contact Form (left) and Info Cards (right) */}
      <section
        aria-label={cp.infoTitle}
        className="mx-auto grid w-full flex-1 items-start gap-4 px-4 py-3 sm:px-6 lg:grid-cols-[1.35fr_0.95fr] lg:items-center lg:gap-6 lg:px-10 lg:py-2.5 2xl:gap-8 2xl:py-6"
      >
        <div className="rounded-2xl border border-[#082B70]/10 bg-white p-4 shadow-[0_10px_30px_rgba(8,43,112,0.08)] sm:p-5 2xl:p-6">
          <div className="mb-3 flex items-center gap-3 2xl:mb-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#082B70] text-white shadow-2xs 2xl:h-10 2xl:w-10">
              <Mail className="h-4 w-4 2xl:h-5 2xl:w-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#082B70] sm:text-lg 2xl:text-xl">
                {cp.formTitle}
              </h2>
              <p className="text-[11px] text-slate-500 2xl:text-xs">{cp.formSub}</p>
            </div>
          </div>

          {receipt ? (
            <div
              role="status"
              className="rounded-xl border border-[#138A3D]/30 bg-emerald-50/70 p-4 text-left 2xl:p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#138A3D]" aria-hidden />
                <div>
                  <h3 className="text-sm font-bold text-[#082B70] 2xl:text-base">
                    {cp.successTitle}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 2xl:text-sm">
                    {cp.refIdLabel}{" "}
                    <span className="font-mono font-bold text-[#082B70]">{receipt.reference}</span>{" "}
                    ({cp.forWord} <span className="font-medium">{receipt.subject}</span>).{" "}
                    {cp.reviewNote}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setReceipt(null)}
                    className="mt-3 rounded-lg border-[#082B70]/25 text-[#082B70] hover:bg-[#EEF5FF]"
                  >
                    {cp.sendAnother}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-2.5 2xl:space-y-3.5"
              noValidate
            >
              {submitError && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                >
                  {submitError}
                </p>
              )}

              <div className="grid gap-2.5 sm:grid-cols-2 2xl:gap-3.5">
                <IconField
                  id="contact-name"
                  label={cp.fullNameLabel}
                  icon={User}
                  required
                  autoComplete="name"
                  placeholder={cp.fullNamePlaceholder}
                  inputClassName="h-8.5 pl-8.5"
                  error={errors.fullName?.message}
                  {...register("fullName")}
                />

                <IconField
                  id="contact-email"
                  label={cp.emailLabel}
                  icon={Mail}
                  required
                  type="email"
                  autoComplete="email"
                  placeholder={cp.emailPlaceholder}
                  inputClassName="h-8.5 pl-8.5"
                  error={errors.email?.message}
                  {...register("email")}
                />

                <IconField
                  id="contact-mobile"
                  label={cp.mobileLabel}
                  icon={Phone}
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel"
                  placeholder={cp.mobilePlaceholder}
                  inputClassName="h-8.5 pl-8.5"
                  error={errors.mobile?.message}
                  {...register("mobile")}
                />

                <div className="space-y-0.5 2xl:space-y-1">
                  <Label
                    htmlFor="contact-subject"
                    className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
                  >
                    {cp.subjectLabel} <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <List
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 2xl:h-4 2xl:w-4"
                      aria-hidden
                    />
                    <select
                      id="contact-subject"
                      aria-invalid={!!errors.subject}
                      defaultValue=""
                      className="h-8.5 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-8.5 pr-8 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#082B70]/25 sm:text-sm 2xl:h-10 2xl:pl-9"
                      {...register("subject")}
                    >
                      <option value="" disabled>
                        {cp.subjectPlaceholder}
                      </option>
                      {cp.subjects.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden
                    />
                  </div>
                  <FieldError message={errors.subject?.message} />
                </div>
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="contact-message"
                  className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
                >
                  {cp.messageLabel} <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Pencil
                    className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 2xl:top-3 2xl:h-4 2xl:w-4"
                    aria-hidden
                  />
                  <Textarea
                    id="contact-message"
                    rows={3}
                    maxLength={500}
                    placeholder={cp.messagePlaceholder}
                    className="min-h-[68px] resize-none rounded-lg border-slate-200 bg-white pl-8.5 pt-2 text-xs sm:text-sm 2xl:min-h-[104px] 2xl:pl-9"
                    aria-invalid={!!errors.message}
                    {...register("message")}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <FieldError message={errors.message?.message} />
                  </div>
                  <span className="ml-auto text-[11px] tabular-nums text-slate-400">
                    {messageText.length} / 500
                  </span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-9 w-full rounded-xl bg-gradient-to-r from-[#F58220] to-[#e66f10] text-sm font-bold text-white shadow-sm transition hover:brightness-105 2xl:h-11"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Send className="h-4 w-4" aria-hidden />
                )}
                {cp.submitBtn}
              </Button>
            </form>
          )}
        </div>

        {/* Right column: Contact Information & Other Support */}
        <div className="space-y-3.5 2xl:space-y-5">
          <div className="rounded-2xl border border-[#082B70]/10 bg-white p-4 shadow-[0_10px_30px_rgba(8,43,112,0.08)] sm:p-5 2xl:p-6">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#082B70] text-white 2xl:h-9 2xl:w-9">
                <Phone className="h-4 w-4" aria-hidden />
              </span>
              <h2 className="text-base font-extrabold text-[#082B70] sm:text-lg">{cp.infoTitle}</h2>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-[#f9fbff]">
              <div className="flex items-start gap-3 p-2.5 sm:px-3.5 2xl:p-3.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#082B70]" aria-hidden />
                <div>
                  <p className="text-[11px] font-medium text-slate-500 2xl:text-xs">
                    {cp.helplineLabel}
                  </p>
                  <p className="text-xs font-bold text-[#082B70] sm:text-sm">{cp.helplineVal}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 sm:px-3.5 2xl:p-3.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#082B70]" aria-hidden />
                <div>
                  <p className="text-[11px] font-medium text-slate-500 2xl:text-xs">
                    {cp.emailInfoLabel}
                  </p>
                  <a
                    href="mailto:support@maanaksetu.example"
                    className="text-xs font-bold text-[#082B70] hover:underline sm:text-sm"
                  >
                    support@maanaksetu.example
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 sm:px-3.5 2xl:p-3.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#082B70]" aria-hidden />
                <div>
                  <p className="text-[11px] font-medium text-slate-500 2xl:text-xs">
                    {cp.addressLabel}
                  </p>
                  <p className="text-xs font-semibold leading-snug text-[#082B70] sm:text-[13px]">
                    {cp.addressVal}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#082B70]/10 bg-white p-4 shadow-[0_10px_30px_rgba(8,43,112,0.08)] sm:p-5 2xl:p-6">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#082B70] text-white 2xl:h-9 2xl:w-9">
                <Headset className="h-4 w-4" aria-hidden />
              </span>
              <h2 className="text-base font-extrabold text-[#082B70] sm:text-lg">
                {cp.supportTitle}
              </h2>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {supportLinks.map(({ label, page, icon: Icon }) => (
                <Link
                  key={page}
                  to="/info/$page"
                  params={{ page }}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#f9fbff] px-3.5 py-2.5 text-xs font-bold text-[#082B70] shadow-2xs transition hover:border-[#082B70]/35 hover:bg-[#EEF5FF] sm:text-sm"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-[#082B70]" aria-hidden />
                    {label}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#082B70]"
                    aria-hidden
                  />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <AuthFeatureStrip />
    </div>
  );
}
