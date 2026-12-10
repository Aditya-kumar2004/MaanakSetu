import { Check, ChevronLeft, ChevronRight, Inbox, RefreshCw, X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  formatTemplate,
  ROLE_DISPLAY_LABELS,
  STATUS_DISPLAY_LABELS,
} from "@/components/admin/adminFormat";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STATUS_STYLE_MAP = {
  ACTIVE: "border-emerald-200 bg-emerald-50 text-[#1E9E4A]",
  OPEN: "border-emerald-200 bg-emerald-50 text-[#1E9E4A]",
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-[#1E9E4A]",
  REPLIED: "border-emerald-200 bg-emerald-50 text-[#1E9E4A]",
  RESOLVED: "border-amber-200 bg-amber-50 text-[#B45309]",
  PENDING: "border-amber-200 bg-amber-50 text-[#B45309]",
  DRAFT: "border-slate-200 bg-slate-100 text-slate-700",
  IN_REVIEW: "border-blue-200 bg-blue-50 text-[#1F2A6B]",
  CLOSED: "border-purple-200 bg-purple-50 text-purple-700",
  SUSPENDED: "border-rose-200 bg-rose-50 text-rose-700",
  INACTIVE: "border-slate-200 bg-slate-100 text-slate-600",
  BUSINESS: "border-emerald-200 bg-emerald-50 text-[#1E9E4A]",
  OFFICER: "border-blue-200 bg-blue-50 text-[#1F2A6B]",
  GATC: "border-purple-200 bg-purple-50 text-purple-700",
  CONTROLLER: "border-orange-200 bg-orange-50 text-[#B45309]",
  ADMIN: "border-indigo-200 bg-indigo-50 text-[#1F2A6B]",
};

const DOT_COLOR_MAP = {
  ACTIVE: "bg-[#1E9E4A]",
  OPEN: "bg-[#1E9E4A]",
  PUBLISHED: "bg-[#1E9E4A]",
  REPLIED: "bg-[#1E9E4A]",
  PENDING: "bg-[#F28C28]",
  RESOLVED: "bg-[#D97706]",
  SUSPENDED: "bg-rose-600",
  INACTIVE: "bg-slate-400",
};

export function StatusBadge({ value, label, showDot = false }) {
  const key = String(value || "").toUpperCase();
  const cls = STATUS_STYLE_MAP[key] || "border-slate-200 bg-slate-100 text-slate-700";
  const resolvedLabel =
    label || ROLE_DISPLAY_LABELS[key] || STATUS_DISPLAY_LABELS[key] || value || "—";
  const dotCls = DOT_COLOR_MAP[key] || "bg-current";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap",
        cls,
      )}
    >
      {showDot && <span className={cn("h-1.5 w-1.5 rounded-full", dotCls)} aria-hidden />}
      {resolvedLabel}
    </span>
  );
}

export function VerifiedTick({ title = "Verified User", size = "md", className }) {
  const sizeCls =
    size === "lg"
      ? "h-6 w-6 ring-2 ring-white"
      : size === "sm"
        ? "h-4 w-4 ring-[1.5px] ring-white"
        : "h-4 w-4 ring-2 ring-white";
  const iconCls = size === "lg" ? "h-3.5 w-3.5" : "h-2.5 w-2.5";

  return (
    <span
      title={title}
      aria-label={title}
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full bg-[#1E9E4A] text-white",
        sizeCls,
        className,
      )}
    >
      <Check className={iconCls} strokeWidth={3} aria-hidden />
    </span>
  );
}

export function UserAvatar({
  name,
  avatarUrl,
  verified = false,
  verifiedTitle = "Verified User",
  size = "md",
  toneClass = "bg-[#1F2A6B] text-white",
  className,
}) {
  const dimCls =
    size === "lg"
      ? "h-20 w-20 text-2xl font-extrabold ring-4 ring-white shadow-md"
      : size === "sm"
        ? "h-7 w-7 text-[11px] font-bold"
        : "h-8 w-8 text-xs font-bold";
  const tickSize = size === "lg" ? "lg" : "sm";
  const initials = String(name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center rounded-full select-none",
        dimCls,
        !avatarUrl && toneClass,
        className,
      )}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name || "User"}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <span>{initials || "U"}</span>
      )}
      {verified && (
        <VerifiedTick
          title={verifiedTitle}
          size={tickSize}
          className={
            size === "lg" ? "absolute right-0.5 bottom-0.5" : "absolute -right-1 -bottom-0.5"
          }
        />
      )}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {Icon && (
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#EAF2FF] text-[#1F2A6B] ring-1 ring-[#C7DCFF]/80"
            aria-hidden
          >
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#1F2A6B] sm:text-2xl">
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
        ))}
      </div>
    </div>
  );
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
          />
        ))}
      </div>
    </div>
  );
}

export function ErrorBanner({ message, onRetry, retryLabel = "Retry" }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"
    >
      <p className="font-medium">{message}</p>
      {onRetry && (
        <Button type="button" size="sm" variant="outline" onClick={onRetry} className="bg-white">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ message, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-12 text-center text-sm text-slate-500">
      <Inbox className="mb-2 h-8 w-8 text-slate-400" aria-hidden />
      <p>{message}</p>
      {actionLabel && onAction && (
        <Button type="button" size="sm" variant="outline" onClick={onAction} className="mt-3">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

function getVisiblePages(current, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      items.push("ellipsis-" + sorted[i]);
    }
    items.push(sorted[i]);
  }
  return items;
}

export function PaginationBar({
  pagination,
  onPageChange,
  onLimitChange,
  copy,
  loading = false,
  pageSizes = [5, 10, 20, 50],
}) {
  const {
    page = 1,
    limit = 20,
    total = 0,
    totalPages = 1,
    hasNextPage,
    hasPrevPage,
  } = pagination || {};
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = total === 0 ? 0 : Math.min(page * limit, total);
  const pageTokens = getVisiblePages(page, totalPages);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
      <p>
        {formatTemplate(copy.showingRange || "Showing {from}-{to} of {total}", {
          from,
          to,
          total,
        })}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {onLimitChange && (
          <label className="flex items-center gap-1.5">
            <span>{copy.perPageLabel || "Rows per page"}:</span>
            <select
              aria-label={copy.perPageLabel || "Rows per page"}
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value) || 20)}
              className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800 focus:border-[#1F2A6B] focus:outline-none"
            >
              {pageSizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={copy.prevBtn || "Previous"}
            disabled={loading || !hasPrevPage}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
          </button>

          {pageTokens.map((tok) =>
            typeof tok === "string" ? (
              <span key={tok} className="px-1.5 text-slate-400">
                ...
              </span>
            ) : (
              <button
                key={tok}
                type="button"
                disabled={loading}
                onClick={() => onPageChange(tok)}
                aria-current={tok === page ? "page" : undefined}
                className={cn(
                  "grid h-8 min-w-8 place-items-center rounded-md border px-2 text-xs font-semibold transition",
                  tok === page
                    ? "border-[#1F2A6B] bg-[#1F2A6B] text-white shadow-2xs"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                )}
              >
                {tok}
              </button>
            ),
          )}

          <button
            type="button"
            aria-label={copy.nextBtn || "Next"}
            disabled={loading || !hasNextPage}
            onClick={() => onPageChange(page + 1)}
            className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminDrawer({ open, onClose, title, children, widthClass = "max-w-xl" }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden />
      <div
        className={cn("relative z-10 flex h-full w-full flex-col bg-white shadow-2xl", widthClass)}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-[#1F2A6B] sm:text-lg">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  children,
  maxWidthClass = "max-w-lg",
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden />
      <div
        className={cn(
          "relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl",
          maxWidthClass,
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#EEF4FF] via-[#F7FAFF] to-white px-6 py-4">
          <div className="flex items-start gap-3">
            {Icon && (
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#1F2A6B] text-white shadow-xs"
                aria-hidden
              >
                <Icon className="h-5 w-5" />
              </span>
            )}
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[#1F2A6B] sm:text-lg">
                {title}
              </h2>
              {subtitle && <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/80 hover:text-slate-800"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#F8FAFD]/60 px-6 py-5 [scrollbar-width:thin]">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
