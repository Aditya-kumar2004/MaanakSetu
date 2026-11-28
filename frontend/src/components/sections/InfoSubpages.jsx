import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  MessageSquare,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
  const [certId, setCertId] = useState("");
  const [categoryIdx, setCategoryIdx] = useState(0);
  const [details, setDetails] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (name.trim().length < 2 || details.trim().length < 10) {
      toast.error(grv.validationError);
      return;
    }
    const refId = `GRV-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setSubmittedRef(refId);
    toast.success(`${grv.recordedPrefix} ${refId}`);
    setName("");
    setCertId("");
    setDetails("");
  }

  return (
    <div className="bg-surface pb-14">
      <PageBreadcrumb title={grv.title} subtitle={grv.subtitle} />
      <div className="mx-auto mt-8 grid w-full gap-8 px-4 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:px-10">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
        >
          <h2 className="text-lg font-bold text-[#082B70]">{grv.formTitle}</h2>
          {submittedRef && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <div>
                <p className="font-bold">
                  {grv.refTitle} {submittedRef}
                </p>
                <p className="text-xs">{grv.refSub}</p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="grv-name">{grv.nameLabel}</Label>
              <Input
                id="grv-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={grv.namePlaceholder}
                required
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
            <Label htmlFor="grv-details">{grv.detailsLabel}</Label>
            <Textarea
              id="grv-details"
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={grv.detailsPlaceholder}
              required
            />
          </div>

          <Button type="submit" variant="saffron" className="gap-2">
            <Send className="h-4 w-4" aria-hidden />
            <span>{grv.submitBtn}</span>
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
