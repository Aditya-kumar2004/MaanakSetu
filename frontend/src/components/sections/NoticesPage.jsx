import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft, ChevronRight, FileText, Info, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { useSite } from "@/i18n/useSite";
import { fetchPublicNotices } from "@/services/notices";

const CATEGORIES = [
  "All Notices",
  "Circulars & Orders",
  "Verification Drives",
  "GATC Empanelment",
  "Public Advisories",
];

const YEARS = ["All Years", "2026", "2025", "2024"];

const CATEGORY_BADGE_MAP = {
  "Circulars & Orders": "bg-[#082B70] text-white",
  "Verification Drives": "bg-[#F58220] text-white",
  "GATC Empanelment": "bg-[#7C3AED] text-white",
  "Public Advisories": "bg-[#138A3D] text-white",
};

const PAGE_SIZE = 10;

function formatNoticeDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}

export function NoticesPage() {
  const { t } = useSite();
  const np = t.noticesPage;
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("All Years");
  const [category, setCategory] = useState("All Notices");
  const [page, setPage] = useState(1);
  const [activeNotice, setActiveNotice] = useState(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return undefined;
    const timer = setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const noticesQuery = useQuery({
    queryKey: ["public-notices", "page", { page, search, category, year }],
    queryFn: () =>
      fetchPublicNotices({
        page,
        limit: PAGE_SIZE,
        search,
        category,
        year,
      }),
    retry: 1,
  });

  const visibleNotices = noticesQuery.data?.items || [];
  const pagination = noticesQuery.data?.pagination || {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };
  const totalItems = pagination.total;
  const totalPages = Math.max(1, pagination.totalPages);
  const startIndex = (pagination.page - 1) * pagination.limit;
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setYear("All Years");
    setCategory("All Notices");
    setPage(1);
  }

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
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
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
              onChange={(e) => {
                setYear(e.target.value);
                setPage(1);
              }}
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
                  ? `${np.allNotices}${category === "All Notices" ? ` (${totalItems})` : ""}`
                  : (np.categories[item] ?? item);
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setCategory(item);
                    setPage(1);
                  }}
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
          {noticesQuery.isLoading ? (
            <div className="space-y-3 p-5" aria-busy="true">
              {[1, 2, 3, 4].map((k) => (
                <div key={k} className="h-10 animate-pulse rounded bg-slate-100" />
              ))}
            </div>
          ) : noticesQuery.isError ? (
            <div className="px-4 py-10 text-center text-sm text-rose-700">
              <p>Could not load published notices from the server.</p>
              <button
                type="button"
                onClick={() => noticesQuery.refetch()}
                className="mt-2 font-semibold text-[#082B70] hover:underline"
              >
                Retry
              </button>
            </div>
          ) : (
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
                        {(search || category !== "All Notices" || year !== "All Years") && (
                          <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-2 font-semibold text-[#082B70] hover:underline"
                          >
                            {np.resetFilters}
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    visibleNotices.map((item, idx) => {
                      const rowNum = startIndex + idx + 1;
                      const badgeStyle =
                        CATEGORY_BADGE_MAP[item.category] ||
                        CATEGORY_BADGE_MAP["Circulars & Orders"];
                      return (
                        <tr key={item.id} className="transition-colors hover:bg-[#EEF5FF]/40">
                          <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-800">
                            {rowNum}. LM/NTC-{String(item.id).padStart(4, "0")}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-600">
                            {formatNoticeDate(item.publishedAt || item.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <span
                              className={`inline-block rounded-full px-3 py-1 text-[11px] font-bold leading-none ${badgeStyle}`}
                            >
                              {np.categories[item.category] ?? item.category}
                            </span>
                          </td>
                          <td className="min-w-[260px] px-4 py-3.5 font-medium text-slate-800">
                            {item.title}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => setActiveNotice(item)}
                              className="inline-flex items-center gap-1.5 font-semibold text-[#082B70] hover:text-[#F58220] hover:underline"
                            >
                              <span>{t.adminPanel.viewBtn}</span>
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
          )}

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
                disabled={!pagination.hasPrevPage}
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
                  aria-current={num === pagination.page ? "page" : undefined}
                  className={`grid h-7 min-w-7 place-items-center rounded-md border px-2 text-xs font-semibold transition ${
                    num === pagination.page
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
                disabled={!pagination.hasNextPage}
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

      {/* Notice Reader Modal */}
      {activeNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeNotice.title}
        >
          <div className="fixed inset-0" onClick={() => setActiveNotice(null)} aria-hidden />
          <div className="relative z-10 w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-[#EEF5FF] px-2.5 py-0.5 text-[11px] font-bold text-[#082B70]">
                  {activeNotice.category}
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-[#082B70]">{activeNotice.title}</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Published: {formatNoticeDate(activeNotice.publishedAt || activeNotice.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveNotice(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="mt-4 max-h-[55dvh] overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
              {activeNotice.body}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
