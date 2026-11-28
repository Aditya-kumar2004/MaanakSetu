import { Check, ChevronDown, Globe } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dict, languages } from "@/i18n/dictionary";
import { useSite } from "@/i18n/useSite";

export function UtilityBar() {
  const { t, lang, setLang, scale, setScale } = useSite();
  const [open, setOpen] = useState(false);
  const currentLang = languages.find((l) => l.code === lang) ?? languages[0];
  const btn = "rounded px-1.5 py-0.5 hover:bg-navy-foreground/15";

  return (
    <div className="bg-[rgb(0,28,92)] text-navy-foreground text-xs">
      <div className="mx-auto flex w-full flex-wrap items-center justify-between gap-2 px-4 py-1 sm:px-6 lg:px-10">
        <div className="flex items-center gap-2">
          <span aria-hidden className="tricolor-bar inline-block h-3 w-5 rounded-[2px]" />
          <span className="font-hindi">भारत सरकार</span>
          <span aria-hidden>|</span>
          <span>Government of India</span>
        </div>
        <div className="flex items-center gap-3">
          <a href="#main" className="hidden underline-offset-2 hover:underline sm:inline">
            {t.skip}
          </a>
          <span aria-hidden className="hidden sm:inline opacity-50">
            |
          </span>
          <div role="group" aria-label="Text size" className="flex items-center gap-0.5">
            <button
              className={btn}
              onClick={() => setScale(scale + 12.5)}
              aria-label="Increase text size"
            >
              A+
            </button>
            <button className={btn} onClick={() => setScale(100)} aria-label="Reset text size">
              A
            </button>
            <button
              className={btn}
              onClick={() => setScale(scale - 12.5)}
              aria-label="Decrease text size"
            >
              A-
            </button>
          </div>
          <span aria-hidden className="opacity-50">
            |
          </span>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Select language"
                aria-expanded={open}
                className={`${btn} inline-flex items-center gap-1.5 cursor-pointer`}
              >
                <Globe className="h-3.5 w-3.5" aria-hidden />
                <span>{currentLang.label}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={6}
              className="w-40 max-h-72 overflow-y-auto p-1 bg-surface text-foreground [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border"
            >
              <ul role="listbox" aria-label="Languages" className="space-y-0">
                {languages.map((item) => {
                  const selected = item.code === lang;
                  return (
                    <li key={item.code} role="option" aria-selected={selected}>
                      <button
                        type="button"
                        onClick={() => {
                          setLang(item.code);
                          setOpen(false);
                          if (item.code !== "en" && !dict[item.code]) {
                            toast.info(
                              `${item.label}: showing English fallback. Full Hindi (हिन्दी) translation is active.`,
                            );
                          }
                        }}
                        className={`flex w-full items-center justify-between gap-1.5 rounded-sm px-2 py-1 text-left text-xs leading-snug cursor-pointer transition-colors hover:bg-secondary ${
                          selected ? "bg-secondary font-semibold text-navy" : ""
                        }`}
                      >
                        <span>{item.label}</span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-navy" aria-hidden />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
}
