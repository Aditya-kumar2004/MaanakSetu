import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft, ChevronRight, FileText, Info, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { officialNotices } from "@/data/mock";
import { useSite } from "@/i18n/useSite";

const CATEGORIES = [
  "All Notices",
  "Circulars & Orders",
  "Verification Drives",
  "GATC Empanelment",
  "Public Advisories",
];

const YEARS = ["All Years", "2026", "2025", "2024"];

const BADGE_CLASSES = {
  urgent: "bg-[#D92D20] text-white",
  gatc: "bg-[#082B70] text-white",
  advisory: "bg-[#138A3D] text-white",
  drive: "bg-[#F58220] text-white",
};

const PAGE_SIZE = 10;

export function NoticesPage() {
  const { t } = useSite();
  const np = t.noticesPage;
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("All Years");
  const [category, setCategory] = useState("All Notices");
  const [page, setPage] = useState(1);

  const query = search.trim().toLowerCase();

  const filteredNotices = officialNotices.filter((item) => {
    const localizedSubject = np.subjects[item.refNo] ?? item.subject;
    const localizedBadge = np.badges[item.badge] ?? item.badge;
    const matchesCategory = category === "All Notices" || item.category === category;
    const matchesYear = year === "All Years" || item.year === year;
    const matchesSearch =
      !query ||
      item.refNo.toLowerCase().includes(query) ||
      item.subject.toLowerCase().includes(query) ||
      localizedSubject.toLowerCase().includes(query) ||
      localizedBadge.toLowerCase().includes(query);

    return matchesCategory && matchesYear && matchesSearch;
  });

  const totalItems = filteredNotices.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleNotices = filteredNotices.slice(startIndex, startIndex + PAGE_SIZE);

  function handleFilterChange(setter, value) {
    setter(value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setYear("All Years");
    setCategory("All Notices");
    setPage(1);
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="bg-white">
      <div className="mx-auto w-full px-4 py-5 sm:px-6 lg:px-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex items-center gap-1.5 text-xs text-slate-500"
        >
          <Link to="/" className="font-medium text-[#082B70] hover:underline">
            {t.homeLabel}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden />
          <span className="font-medium text-slate-700">{np.breadcrumb}</span>
        </nav>

        {/* Page Banner */}
        <div className="rounded-xl border border-blue-100 border-l-[4px] border-l-[#082B70] bg-[#EEF5FF] px-5 py-4 sm:px-6">
          <h1 className="text-xl font-extrabold text-[#082B70] sm:text-2xl">{np.bannerTitle}</h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">{np.bannerSub}</p>
        </div>

        {/* Search, Year Filter, and Category Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Input
              type="search"
              value={search}
              onChange={(e) => handleFilterChange(setSearch, e.target.value)}
              placeholder={np.searchPlaceholder}
              aria-label={np.searchPlaceholder}
              className="h-9 rounded-lg border-slate-200 bg-white pr-8 text-xs sm:text-sm"
            />
            <Search
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
          </div>

          <div className="relative">
            <select
              value={year}
              onChange={(e) => handleFilterChange(setYear, e.target.value)}
              aria-label={np.yearLabel}
              className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#082B70]/25 sm:text-sm"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y === "All Years" ? np.yearLabel : y}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
          </div>

          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Categories">
            {CATEGORIES.map((item) => {
              const isSelected = category === item;
              const label =
                item === "All Notices"
                  ? `${np.allNotices} (${officialNotices.length})`
                  : (np.categories[item] ?? item);
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleFilterChange(setCategory, item)}
                  className={`h-9 rounded-lg border px-3.5 text-xs font-semibold transition sm:text-[13px] ${
                    isSelected
                      ? "border-[#082B70] bg-[#082B70] text-white shadow-2xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-[#082B70]/40 hover:text-[#082B70]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notices Table Card */}
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_6px_22px_rgba(8,43,112,0.05)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-[#082B70]">
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold">
                    {np.headers.refNo}
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold">
                    {np.headers.date}
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold">
                    {np.headers.category}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {np.headers.subject}
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-bold">
                    {np.headers.action}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleNotices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      <p>{np.emptyText}</p>
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="mt-2 font-semibold text-[#082B70] hover:underline"
                      >
                        {np.resetFilters}
                      </button>
                    </td>
                  </tr>
                ) : (
                  visibleNotices.map((item, idx) => {
                    const rowNum = startIndex + idx + 1;
                    const badgeStyle = BADGE_CLASSES[item.badgeTone] || BADGE_CLASSES.gatc;
                    return (
                      <tr key={item.refNo} className="transition-colors hover:bg-[#EEF5FF]/40">
                        <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-800">
                          {rowNum}. {item.refNo}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-600">
                          {item.date}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-[11px] font-bold leading-none ${badgeStyle}`}
                          >
                            {np.badges[item.badge] ?? item.badge}
                          </span>
                        </td>
                        <td className="min-w-[260px] px-4 py-3.5 font-medium text-slate-800">
                          {np.subjects[item.refNo] ?? item.subject}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() =>
                              toast.info(
                                `Document preview for ${item.refNo} (${item.size}) will connect to the document server.`,
                              )
                            }
                            className="inline-flex items-center gap-1.5 font-semibold text-[#082B70] hover:text-[#F58220] hover:underline"
                          >
                            <span>
                              {np.downloadPdf} ({item.size})
                            </span>
                            <FileText className="h-3.5 w-3.5 text-[#D92D20]" aria-hidden />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-3 text-xs text-slate-600">
            <p>
              {totalItems === 0
                ? np.showingZero
                : `${np.showingPrefix} ${startIndex + 1}-${Math.min(startIndex + PAGE_SIZE, totalItems)} ${np.showingOf} ${totalItems} ${np.entriesLabel}`}
            </p>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="grid h-7 w-7 place-items-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
              </button>

              {pageNumbers.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  aria-current={num === currentPage ? "page" : undefined}
                  className={`grid h-7 min-w-7 place-items-center rounded-md border px-2 text-xs font-semibold transition ${
                    num === currentPage
                      ? "border-[#082B70] bg-[#EEF5FF] text-[#082B70]"
                      : "border-transparent text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className="grid h-7 w-7 place-items-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>
        </div>

        {/* Help / Archive Info Bar */}
        <p className="mt-5 flex flex-wrap items-center justify-center gap-1.5 text-center text-xs text-slate-600">
          <Info className="h-4 w-4 shrink-0 text-[#082B70]" aria-hidden />
          <span>{np.archiveHelp}</span>
          <a
            href="mailto:support@maanaksetu.example"
            className="font-semibold text-[#082B70] underline hover:text-[#F58220]"
          >
            support@maanaksetu.example
          </a>
          <span>{np.orWord}</span>
          <Link
            to="/contact"
            className="font-semibold text-[#082B70] underline hover:text-[#F58220]"
          >
            {np.openContact}
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
