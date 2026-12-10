import { Link } from "@tanstack/react-router";
import { Award, CheckSquare, ClipboardCheck, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";

const ICONS = {
  applications: CheckSquare,
  inspections: ClipboardCheck,
  instruments: Scale,
  certificates: Award,
};

export function ComingSoonView({ moduleKey }) {
  const { t } = useSite();
  const cs = t.adminPanel.comingSoon;
  const info = cs.modules[moduleKey] || cs.modules.applications;
  const Icon = ICONS[moduleKey] || CheckSquare;

  return (
    <div className="flex min-h-[55dvh] items-center justify-center">
      <div className="w-full max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-2xs">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#EEF5FF] text-[#1F2A6B]">
          <Icon className="h-7 w-7" aria-hidden />
        </span>
        <span className="mt-4 inline-block rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-bold text-[#B45309]">
          {cs.badge}
        </span>
        <h1 className="mt-3 text-xl font-extrabold text-[#1F2A6B] sm:text-2xl">{info.title}</h1>
        <p className="mt-2 text-sm text-slate-600">{info.summary}</p>
        <p className="mt-3 text-xs text-slate-500">{cs.desc}</p>
        <Button asChild size="sm" className="mt-6 bg-[#1F2A6B] text-white hover:bg-[#162055]">
          <Link to="/admin">{cs.backBtn}</Link>
        </Button>
      </div>
    </div>
  );
}
