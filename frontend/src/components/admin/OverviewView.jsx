import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock,
  FileBadge2,
  FlaskConical,
  Mail,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import {
  formatAuditActionLabel,
  formatAuditSummary,
  formatDateTime,
  formatEntityCategory,
} from "@/components/admin/adminFormat";
import { ErrorBanner, OverviewSkeleton, StatusBadge } from "@/components/admin/AdminUi";
import {
  CategoryBarsChart,
  GrievanceDonutChart,
  RegistrationsLineChart,
} from "@/components/admin/OverviewCharts";
import { useSite } from "@/i18n/useSite";
import { fetchAdminOverview } from "@/services/admin";

export function OverviewView({ user }) {
  const { t } = useSite();
  const ap = t.adminPanel;
  const ov = ap.overview;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: fetchAdminOverview,
  });

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  if (isLoading) return <OverviewSkeleton />;
  if (isError) {
    return (
      <ErrorBanner
        message={error?.message || ap.loadError}
        onRetry={() => refetch()}
        retryLabel={ap.retryBtn}
      />
    );
  }

  const counts = data?.counts || {};
  const attention = data?.attention || {};
  const usersByRole = counts.usersByRole || {};
  const grievancesByStatus = counts.grievancesByStatus || {};

  const kpiCards = [
    {
      label: ov.totalUsers,
      value: counts.totalUsers ?? 0,
      sub: `${ov.activeLabel}: ${counts.usersByStatus?.ACTIVE ?? 0}`,
      icon: Users,
      bg: "bg-[#EAF2FF]/70 border-[#C7DCFF]",
      iconBox: "bg-white text-[#1F4BB8]",
      to: "/admin/users",
    },
    {
      label: ov.businesses,
      value: counts.businesses ?? 0,
      sub: `${counts.contactMessages?.last30Days ?? 0} ${ov.contacts30}`,
      icon: Building2,
      bg: "bg-[#FFF3E4]/80 border-[#FDE0B8]",
      iconBox: "bg-white text-[#F28C28]",
      to: "/admin/businesses",
    },
    {
      label: ov.totalGrievances,
      value: counts.totalGrievances ?? 0,
      sub: `${t.dashboard.statuses.OPEN}: ${grievancesByStatus.OPEN ?? 0}`,
      icon: AlertTriangle,
      bg: "bg-[#EAF9EF]/80 border-[#BCECCB]",
      iconBox: "bg-white text-[#1E9E4A]",
      to: "/admin/grievances",
    },
    {
      label: ov.testCentres,
      value: counts.testCentres ?? 0,
      sub: `${ov.activeLabel}: ${counts.activeTestCentres ?? 0}`,
      icon: FlaskConical,
      bg: "bg-[#F3EDFF]/80 border-[#DFD2FF]",
      iconBox: "bg-white text-[#7C3AED]",
      to: "/admin/test-centres",
    },
  ];

  const roleCards = [
    {
      label: ov.roles.BUSINESS,
      count: usersByRole.BUSINESS ?? 0,
      icon: Building2,
      box: "bg-[#EAF9EF] text-[#1E9E4A]",
    },
    {
      label: ov.roles.OFFICER,
      count: usersByRole.OFFICER ?? 0,
      icon: UserCheck,
      box: "bg-[#EAF2FF] text-[#1F4BB8]",
    },
    {
      label: ov.roles.GATC,
      count: usersByRole.GATC ?? 0,
      icon: FlaskConical,
      box: "bg-[#F3EDFF] text-[#7C3AED]",
    },
    {
      label: ov.roles.ADMIN_CTRL,
      count: (usersByRole.ADMIN ?? 0) + (usersByRole.CONTROLLER ?? 0),
      icon: ShieldCheck,
      box: "bg-[#FFF3E4] text-[#F28C28]",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Greeting + Date Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#1F2A6B] sm:text-2xl">
            {ap.welcomePrefix} {user?.fullName || ap.adminRoleTitle}
          </h1>
          <p className="text-xs text-slate-600 sm:text-sm">{ap.subtitle}</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2A6B] shadow-2xs">
          <CalendarDays className="h-4 w-4 text-[#F28C28]" aria-hidden />
          <span>{todayLabel}</span>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className={`group flex items-center justify-between rounded-2xl border p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md ${card.bg}`}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl shadow-2xs ${card.iconBox}`}
                >
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                <div>
                  <p className="text-2xl font-extrabold leading-none text-[#1F2A6B]">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs font-bold text-slate-700">{card.label}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#1E9E4A]">{card.sub}</p>
                </div>
              </div>
              <ChevronRight
                className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1F2A6B]"
                aria-hidden
              />
            </Link>
          );
        })}
      </div>

      {/* Middle Row: 12-Month Line Chart + Grievance Status Donut + Needs Attention */}
      <div className="grid gap-4 lg:grid-cols-3">
        <RegistrationsLineChart
          data={data?.registrationsByMonth || []}
          title={ov.registrationsChart}
        />

        <GrievanceDonutChart
          counts={grievancesByStatus}
          total={counts.totalGrievances ?? 0}
          title={ov.grievancesByStatus}
          totalLabel={ov.totalLabel}
          statusLabels={t.dashboard.statuses}
        />

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#F28C28]" aria-hidden />
            <h2 className="text-sm font-bold text-[#1F2A6B] sm:text-base">{ov.needsAttention}</h2>
          </div>

          <div className="space-y-2.5">
            <Link
              to="/admin/grievances"
              className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/75 px-3.5 py-2.5 transition hover:bg-rose-100/60"
            >
              <div>
                <p className="text-xs font-bold text-rose-800">
                  {attention.overdueGrievancesCount ?? 0} {ov.overdueGrievances}
                </p>
                <p className="text-[11px] text-rose-700/80">{ov.overdueSub}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-rose-600" aria-hidden />
            </Link>

            <Link
              to="/admin/users"
              className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 transition hover:bg-amber-100/60"
            >
              <div>
                <p className="text-xs font-bold text-amber-900">
                  {attention.pendingAccountsCount ?? 0} {ov.pendingAccounts}
                </p>
                <p className="text-[11px] text-amber-800/80">{ov.pendingSub}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-amber-700" aria-hidden />
            </Link>

            <Link
              to="/admin/contact-messages"
              className="flex items-center justify-between rounded-xl border border-blue-200 bg-[#EEF5FF]/80 px-3.5 py-2.5 transition hover:bg-blue-100/60"
            >
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#1F4BB8]" aria-hidden />
                <div>
                  <p className="text-xs font-bold text-[#1F2A6B]">
                    {counts.contactMessages?.last30Days ?? 0} {ov.contacts30}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {ov.contacts7}: {counts.contactMessages?.last7Days ?? 0}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#1F4BB8]" aria-hidden />
            </Link>
          </div>
        </div>
      </div>

      {/* Third Row: Users by Role + Grievances by Category + Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <h2 className="mb-4 text-sm font-bold text-[#1F2A6B] sm:text-base">{ov.usersByRole}</h2>
          <div className="grid grid-cols-2 gap-3">
            {roleCards.map((rc) => {
              const Icon = rc.icon;
              return (
                <div
                  key={rc.label}
                  className="flex flex-col items-center rounded-xl border border-slate-100 bg-[#F5F7FB] px-3 py-3 text-center"
                >
                  <span className={`grid h-9 w-9 place-items-center rounded-lg ${rc.box}`}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <p className="mt-2 text-xl font-extrabold text-[#1F2A6B]">{rc.count}</p>
                  <p className="text-[11px] font-semibold text-slate-600">{rc.label}</p>
                </div>
              );
            })}
          </div>
        </div>

        <CategoryBarsChart
          rows={data?.grievancesByCategory || []}
          title={ov.grievancesByCategory}
          emptyText={ov.noData}
        />

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#1F4BB8]" aria-hidden />
              <h2 className="text-sm font-bold text-[#1F2A6B] sm:text-base">{ov.recentActivity}</h2>
            </div>
            <Link
              to="/admin/audit-logs"
              className="text-xs font-semibold text-[#1F4BB8] hover:underline"
            >
              {ov.viewAll} &rarr;
            </Link>
          </div>

          {(data?.recentAuditLogs || []).length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">{ov.noData}</p>
          ) : (
            <ul className="space-y-2.5 text-xs">
              {(data?.recentAuditLogs || []).slice(0, 5).map((log) => (
                <li key={log.id} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1E9E4A]" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-800">
                      {formatAuditSummary(log)}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="h-3 w-3" aria-hidden />
                      <span>{formatDateTime(log.createdAt)}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Bottom: Latest Audit Logs Table */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileBadge2 className="h-4 w-4 text-[#1F2A6B]" aria-hidden />
            <h2 className="text-sm font-bold text-[#1F2A6B] sm:text-base">{ov.latestAuditLogs}</h2>
          </div>
          <Link
            to="/admin/audit-logs"
            className="text-xs font-semibold text-[#1F4BB8] hover:underline"
          >
            {ov.viewAll} &rarr;
          </Link>
        </div>

        {(data?.recentAuditLogs || []).length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">{ov.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F5F7FB] font-bold text-[#1F2A6B]">
                <tr>
                  <th className="px-3 py-2.5">{ov.auditHeaders.time}</th>
                  <th className="px-3 py-2.5">{ov.auditHeaders.actor}</th>
                  <th className="px-3 py-2.5">{ov.auditHeaders.action}</th>
                  <th className="px-3 py-2.5">{ov.auditHeaders.entity}</th>
                  <th className="px-3 py-2.5">{ov.auditHeaders.details}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentAuditLogs || []).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {log.actorName || log.actorEmail || log.actorRole}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge
                        value={log.actorRole}
                        label={formatAuditActionLabel(log.action)}
                      />
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">
                      {formatEntityCategory(log.entityType)}
                    </td>
                    <td
                      className="max-w-md truncate px-3 py-2.5 text-slate-700"
                      title={formatAuditSummary(log)}
                    >
                      {formatAuditSummary(log)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
