import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  Loader2,
  Lock,
  LogIn,
  MonitorCheck,
  QrCode,
  RefreshCw,
  User,
} from "lucide-react";
import { useState } from "react";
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
import { useSite } from "@/i18n/useSite";
import { login } from "@/services/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login – MaanakSetu" },
      {
        name: "description",
        content: "Sign in to MaanakSetu as a business, officer, test centre or administrator.",
      },
      { property: "og:title", content: "Login – MaanakSetu" },
      { property: "og:description", content: "Sign in to the MaanakSetu verification portal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

const leftBenefitIcons = [MonitorCheck, QrCode, Bell, BarChart3];

function generateCaptcha() {
  return Math.random().toString(36).slice(2, 7).toUpperCase();
}

function createLoginSchema(expectedCaptcha) {
  return z
    .object({
      identifier: z
        .string()
        .trim()
        .min(1, "Enter your email or mobile number")
        .refine(
          (val) => /^\S+@\S+\.\S+$/.test(val) || /^[6-9]\d{9}$/.test(val),
          "Enter a valid email or 10-digit mobile number",
        ),
      password: z.string().min(8, "Password must be at least 8 characters"),
      captcha: z.string().trim().min(1, "Enter the characters shown"),
      remember: z.boolean(),
    })
    .refine((data) => data.captcha.toUpperCase() === expectedCaptcha, {
      path: ["captcha"],
      message: "Captcha does not match. Try again.",
    });
}

function LoginPage() {
  const { t } = useSite();
  const navigate = useNavigate();
  const [captcha, setCaptcha] = useState("7KQ2M");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createLoginSchema(captcha)),
    defaultValues: { identifier: "", password: "", captcha: "", remember: false },
  });

  async function onSubmit(formData) {
    try {
      const res = await login({
        identifier: formData.identifier,
        password: formData.password,
      });
      toast.success(res.message || "Login successful.");
      navigate({ to: "/dashboard/$role", params: { role: res.user.role } });
    } catch (err) {
      toast.error(err.message || "Invalid login credentials.");
    }
  }

  return (
    <section
      aria-label="Sign in to MaanakSetu"
      className="relative flex flex-1 min-h-0 flex-col justify-between overflow-x-hidden bg-[#EEF5FF] bg-[radial-gradient(circle_at_22%_35%,#ffffff_0%,#EEF5FF_55%,#dfecfd_100%)]"
    >
      <div className="mx-auto grid w-full flex-1 items-center gap-4 px-4 py-1 sm:px-6 lg:grid-cols-[1.18fr_410px] lg:gap-6 lg:px-10 lg:py-0.5 2xl:grid-cols-[1.25fr_460px] 2xl:gap-12 2xl:px-14 2xl:py-5">
        {/* Left side: branding, benefits, and weighing illustration */}
        <div className="flex flex-col justify-center">
          <div className="max-w-xl">
            <span className="tricolor-bar mb-1.5 inline-block h-1 w-10 rounded-full" aria-hidden />
            <h1 className="text-2xl font-extrabold tracking-tight text-[#082B70] lg:text-[1.9rem] lg:leading-none 2xl:text-[2.8rem]">
              {t.brand}
            </h1>
            <p className="mt-0.5 text-base font-bold text-[#082B70]/85 lg:text-base 2xl:text-2xl">
              {t.loginPage.tagline}
            </p>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-600 2xl:mt-1.5 2xl:text-sm">
              {t.loginPage.intro}
            </p>
          </div>

          <div className="mt-3 grid items-center gap-4 md:grid-cols-[225px_1fr] 2xl:mt-6 2xl:grid-cols-[265px_1fr] 2xl:gap-8">
            <ul className="space-y-2 2xl:space-y-4">
              {t.loginPage.leftBenefits.map(({ title, text }, idx) => {
                const Icon = leftBenefitIcons[idx];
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
                src="/images/Indian%20Scale%20Verification%20Certificate.png"
                alt="Digital weighing scale with calibration weight and verified Legal Metrology certificate"
                width={1152}
                height={768}
                fetchPriority="high"
                decoding="async"
                className="h-auto max-h-[175px] w-full max-w-[290px] select-none object-contain sm:max-h-[195px] lg:max-h-[205px] lg:max-w-[330px] 2xl:max-h-[400px] 2xl:max-w-[540px]"
              />
            </div>
          </div>
        </div>

        {/* Right side: sign-in form card */}
        <div className="mx-auto w-full max-w-[400px] rounded-2xl border border-[#082B70]/10 bg-white px-4 py-1.5 shadow-[0_14px_40px_rgba(8,43,112,0.12)] sm:px-4 sm:py-2 2xl:max-w-[450px] 2xl:p-5">
          <div className="text-center">
            <img
              src="/images/maanaksetu-logo.webp"
              alt="MaanakSetu logo"
              width={420}
              height={336}
              decoding="async"
              className="mx-auto h-5 w-auto 2xl:h-10"
            />
            <h2 className="mt-0.5 text-[15px] font-extrabold text-[#082B70] sm:text-base 2xl:mt-1.5 2xl:text-xl">
              {t.loginPage.cardTitle}
            </h2>
            <p className="text-[11px] leading-tight text-slate-500 2xl:text-xs">
              {t.loginPage.cardSub}
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mt-1.5 space-y-1.5 2xl:mt-4 2xl:space-y-3"
          >
            <IconField
              id="identifier"
              label={t.loginPage.idLabel}
              icon={User}
              required
              autoComplete="username"
              placeholder={t.loginPage.idPlaceholder}
              error={errors.identifier?.message}
              {...register("identifier")}
            />

            <IconField
              id="password"
              label={t.loginPage.passLabel}
              icon={Lock}
              required
              isPassword
              autoComplete="current-password"
              placeholder={t.loginPage.passPlaceholder}
              error={errors.password?.message}
              {...register("password")}
            />

            {/* Security verification captcha */}
            <div className="space-y-0.5 2xl:space-y-1">
              <Label
                htmlFor="captcha"
                className="text-[11px] font-semibold text-slate-800 2xl:text-xs"
              >
                {t.loginPage.captchaLabel} <span className="text-destructive">*</span>
              </Label>
              <div className="flex items-center gap-2">
                <div
                  aria-label={`Captcha: ${captcha.split("").join(" ")}`}
                  className="grid h-8 w-24 shrink-0 select-none place-items-center rounded-lg border border-slate-200 bg-[#EEF5FF] font-mono text-xs font-bold italic tracking-[0.2em] text-[#082B70] line-through decoration-[#F58220]/70 2xl:h-9 2xl:text-sm"
                >
                  {captcha}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 shrink-0 rounded-lg border-slate-200 bg-white 2xl:h-9 2xl:w-9"
                  aria-label={t.loginPage.newCaptchaLabel}
                  onClick={() => setCaptcha(generateCaptcha())}
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#082B70]" />
                </Button>
                <Input
                  id="captcha"
                  className="h-8 rounded-lg border-slate-200 bg-white text-xs sm:text-sm 2xl:h-9"
                  placeholder={t.loginPage.captchaPlaceholder}
                  aria-invalid={!!errors.captcha}
                  {...register("captcha")}
                />
              </div>
              <FieldError message={errors.captcha?.message} />
            </div>

            <div className="flex items-center justify-between pt-0.5 text-[11px] 2xl:text-xs">
              <label className="flex items-center gap-2 text-slate-600">
                <Checkbox
                  checked={watch("remember")}
                  onCheckedChange={(checked) => setValue("remember", checked === true)}
                />
                <span>{t.loginPage.remember}</span>
              </label>
              <Link
                to="/info/$page"
                params={{ page: "help" }}
                className="font-semibold text-[#082B70] hover:text-[#F58220] hover:underline"
              >
                {t.loginPage.forgotPass}
              </Link>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-8 w-full rounded-lg bg-gradient-to-r from-[#F58220] to-[#e66e0a] text-xs font-semibold text-white shadow-sm transition-all hover:from-[#e67312] hover:to-[#cf5f04] hover:shadow-md sm:text-sm 2xl:h-10"
            >
              {isSubmitting ? <Loader2 className="animate-spin" /> : <LogIn className="h-4 w-4" />}
              {t.login}
            </Button>

            <p className="text-center text-[11px] text-slate-600 2xl:text-xs">
              {t.loginPage.newHere}{" "}
              <Link to="/register" className="font-bold text-[#138A3D] hover:underline">
                {t.registerHere}
              </Link>
            </p>
          </form>
        </div>
      </div>

      <AuthFeatureStrip />
    </section>
  );
}
