import { Accessibility } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";

export function AccessibilityButton() {
  const { t, scale, setScale, lang, setLang } = useSite();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          aria-label={t.a11y.ariaLabel}
          className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-navy text-navy-foreground shadow-float hover:bg-navy-deep"
        >
          <Accessibility className="h-7 w-7" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 space-y-3">
        <p className="text-sm font-semibold">{t.a11y.title}</p>
        <div className="flex items-center justify-between text-sm">
          <span>
            {t.a11y.textSize} ({Math.round(scale)}%)
          </span>
          <div className="flex gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setScale(scale - 12.5)}
              aria-label="Decrease text size"
            >
              A-
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setScale(scale + 12.5)}
              aria-label="Increase text size"
            >
              A+
            </Button>
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={() => setLang(lang === "en" ? "hi" : "en")}
        >
          {lang === "hi" ? t.a11y.switchToEn : t.a11y.switchToHi}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
