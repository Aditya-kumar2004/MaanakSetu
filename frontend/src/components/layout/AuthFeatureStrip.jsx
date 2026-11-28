import { QrCode, ShieldCheck, Users, Zap } from "lucide-react";
import { useSite } from "@/i18n/useSite";

const pillarIcons = [ShieldCheck, Zap, QrCode, Users];

export function AuthFeatureStrip() {
  const { t } = useSite();
  return (
    <div>
      <div
        className="h-0.5 w-full bg-gradient-to-r from-[#F58220] via-white to-[#138A3D] opacity-75"
        aria-hidden
      />
      <div className="bg-gradient-to-r from-[#061B59] via-[#082B70] to-[#061B59] text-white">
        <div className="mx-auto grid w-full gap-2 px-4 py-1 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-10 2xl:px-14 2xl:py-2.5">
          {t.authStrip.map(({ title, text }, idx) => {
            const Icon = pillarIcons[idx];
            return (
              <div key={idx} className="flex items-center gap-2 2xl:gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-white/25 bg-white/10 2xl:h-8 2xl:w-8">
                  <Icon className="h-3 w-3 text-white 2xl:h-4 2xl:w-4" aria-hidden />
                </span>
                <div className="leading-tight">
                  <p className="text-[11px] font-bold text-white 2xl:text-xs">{title}</p>
                  <p className="text-[10px] text-white/80 2xl:text-[11px]">{text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
