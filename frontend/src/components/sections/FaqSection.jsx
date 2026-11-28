import { Link } from "@tanstack/react-router";
import {
  Briefcase,
  Headset,
  HelpCircle,
  Info,
  MessageSquare,
  Minus,
  Plus,
  Search,
  UserCheck,
} from "lucide-react";
import { useState } from "react";
import { Reveal } from "@/components/common/Reveal";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { faqs } from "@/data/mock";
import { useSite } from "@/i18n/useSite";

const FAQ_CATEGORIES = [
  { id: "All Questions", key: "all", icon: MessageSquare },
  { id: "Business & Traders", key: "business", icon: Briefcase },
  { id: "Inspections & GATC", key: "gatc", icon: Info },
  { id: "Citizens & Verification", key: "citizens", icon: UserCheck },
];

export function FaqSection() {
  const { t } = useSite();
  const [selectedCategory, setSelectedCategory] = useState("All Questions");
  const [searchText, setSearchText] = useState("");
  const [openQuestion, setOpenQuestion] = useState(faqs[0]?.q ?? "");

  const query = searchText.trim().toLowerCase();

  // Keep original 01..06 numbering and stable keys while rendering localized text
  const numberedFaqs = faqs.map((item, idx) => ({
    ...item,
    qText: t.faq.items[idx]?.q ?? item.q,
    aText: t.faq.items[idx]?.a ?? item.a,
    numberLabel: String(idx + 1).padStart(2, "0"),
  }));

  const visibleFaqs = numberedFaqs.filter((item) => {
    const matchesCategory =
      selectedCategory === "All Questions" || item.category === selectedCategory;
    const matchesSearch =
      !query ||
      item.qText.toLowerCase().includes(query) ||
      item.aText.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  function getCategoryCount(categoryId) {
    if (categoryId === "All Questions") return faqs.length;
    return faqs.filter((f) => f.category === categoryId).length;
  }

  return (
    <section id="faq" className="py-12">
      <Reveal className="mx-auto grid w-full items-start gap-8 px-4 sm:px-6 lg:grid-cols-[310px_1fr] lg:gap-10 lg:px-10">
        {/* Left column: Help heading, category tabs, and Support card */}
        <aside className="space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-3 py-1 text-[11px] font-bold tracking-wider text-[#F58220]">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden />
              {t.faq.badge}
            </span>

            <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-[#082B70] sm:text-[1.75rem]">
              {t.faqTitle}
            </h2>
            <span
              aria-hidden
              className="tricolor-bar mt-2.5 block h-1 w-full max-w-[230px] rounded-full"
            />
            <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">{t.faq.sub}</p>
          </div>

          {/* Category Filter List */}
          <div className="space-y-2" role="tablist" aria-label="FAQ categories">
            {FAQ_CATEGORIES.map(({ id, key, icon: Icon }) => {
              const active = selectedCategory === id;
              const count = getCategoryCount(id);
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition sm:text-[13px] ${
                    active
                      ? "border-[#082B70] bg-[#082B70] text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-[#082B70]/40 hover:text-[#082B70]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-slate-400"}`}
                      aria-hidden
                    />
                    <span>{t.faq.categories[key]}</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active ? "bg-white text-[#082B70]" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {active && id === "All Questions" ? `(${count})` : count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Support Team Box */}
          <div className="rounded-2xl bg-gradient-to-br from-[#082B70] to-[#061B59] p-5 text-white shadow-[0_12px_28px_rgba(8,43,112,0.18)]">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Headset className="h-5 w-5 text-white" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">{t.faq.supportTitle}</h3>
              </div>
            </div>

            <p className="mt-3 text-xs text-white/80">{t.faq.supportQuestion}</p>
            <Link
              to="/info/$page"
              params={{ page: "grievance" }}
              className="mt-0.5 inline-block text-xs font-semibold text-[#4ADE80] hover:underline"
            >
              {t.faq.raiseGrievance}
            </Link>

            <Link
              to="/contact"
              className="mt-3.5 flex h-10 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#F58220] to-[#e66f10] text-xs font-bold text-white shadow-sm transition hover:brightness-105 sm:text-sm"
            >
              {t.faq.contactHelpdesk}
            </Link>
          </div>
        </aside>

        {/* Right column: Search bar and expandable numbered FAQ cards */}
        <div className="space-y-3.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <Input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t.faq.searchPlaceholder}
              aria-label={t.faq.searchPlaceholder}
              className="h-10 rounded-xl border-slate-200 bg-white pl-10 text-xs shadow-2xs sm:text-sm"
            />
          </div>

          {visibleFaqs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              <p>
                {t.faq.noResults} &ldquo;{searchText}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchText("");
                  setSelectedCategory("All Questions");
                }}
                className="mt-2 font-semibold text-[#082B70] hover:underline"
              >
                {t.faq.showAll}
              </button>
            </div>
          ) : (
            <Accordion
              type="single"
              collapsible
              value={openQuestion}
              onValueChange={setOpenQuestion}
              className="space-y-3"
            >
              {visibleFaqs.map((item) => {
                const isOpen = openQuestion === item.q;
                return (
                  <AccordionItem
                    key={item.q}
                    value={item.q}
                    className={`overflow-hidden rounded-xl border transition ${
                      isOpen
                        ? "border-blue-100 border-l-[4px] border-l-[#F58220] bg-[#f8fbff] shadow-[0_8px_22px_rgba(8,43,112,0.06)]"
                        : "border-slate-200/90 bg-white shadow-2xs hover:border-blue-200"
                    }`}
                  >
                    <AccordionTrigger
                      hideChevron
                      className="gap-3 px-4 py-3.5 text-left hover:no-underline sm:px-5"
                    >
                      <span className="flex items-center gap-3">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#082B70] text-xs font-bold text-white">
                          {item.numberLabel}
                        </span>
                        <span className="text-sm font-bold text-[#082B70] sm:text-[15px]">
                          {item.qText}
                        </span>
                      </span>
                      <span className="grid h-6 w-6 shrink-0 place-items-center text-slate-500">
                        {isOpen ? (
                          <Minus className="h-4 w-4" aria-hidden />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden />
                        )}
                      </span>
                    </AccordionTrigger>

                    <AccordionContent className="px-4 pb-4 text-xs leading-relaxed text-slate-700 sm:px-5 sm:text-sm">
                      {item.aText}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </div>
      </Reveal>
    </section>
  );
}
