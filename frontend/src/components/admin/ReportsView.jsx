import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BarChart3, Building2, Download, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorBanner, PageHeader, TableSkeleton } from "@/components/admin/AdminUi";
import { CategoryBarsChart } from "@/components/admin/OverviewCharts";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";
import { exportAdminReportCsv, fetchAdminReportsSummary } from "@/services/admin";

export function ReportsView() {
  const { t } = useSite();
  const ap = t.adminPanel;
  const rCopy = ap.reports;
  const [downloading, setDownloading] = useState("");

  const summaryQuery = useQuery({
    queryKey: ["admin", "reports-summary"],
    queryFn: fetchAdminReportsSummary,
  });

  const handleDownload = async (type) => {
    setDownloading(type);
    try {
      await exportAdminReportCsv(type);
      toast.success(`Exported ${type} CSV report.`);
    } catch (err) {
      toast.error(err?.message || "Export failed.");
    } finally {
      setDownloading("");
    }
  };

  if (summaryQuery.isLoading) return <TableSkeleton rows={6} />;
  if (summaryQuery.isError) {
    return (
      <ErrorBanner
        message={summaryQuery.error?.message || ap.loadError}
        onRetry={() => summaryQuery.refetch()}
        retryLabel={ap.retryBtn}
      />
    );
  }

  const data = summaryQuery.data || {};
  const gm = data.grievanceMetrics || {};

  return (
    <div className="space-y-5">
      <PageHeader icon={BarChart3} title={rCopy.title} subtitle={rCopy.subtitle} />

      {/* Export Cards */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h2 className="mb-4 text-sm font-bold text-[#1F2A6B] sm:text-base">{rCopy.exportTitle}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              type: "users",
              title: rCopy.exportUsers,
              desc: rCopy.exportUsersDesc,
              icon: Users,
              cardBg: "bg-[#EAF2FF]/65 border-[#C7DCFF]",
              iconCls: "bg-white text-[#1F4BB8]",
            },
            {
              type: "grievances",
              title: rCopy.exportGrievances,
              desc: rCopy.exportGrievancesDesc,
              icon: AlertTriangle,
              cardBg: "bg-[#EAF9EF]/65 border-[#BCECCB]",
              iconCls: "bg-white text-[#1E9E4A]",
            },
            {
              type: "businesses",
              title: rCopy.exportBusinesses,
              desc: rCopy.exportBusinessesDesc,
              icon: Building2,
              cardBg: "bg-[#FFF3E4]/70 border-[#FDE0B8]",
              iconCls: "bg-white text-[#F28C28]",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.type}
                className={`flex flex-col justify-between rounded-2xl border p-4 shadow-2xs ${item.cardBg}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full shadow-2xs ${item.iconCls}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#1F2A6B]">{item.title}</h3>
                    <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={downloading === item.type}
                  onClick={() => handleDownload(item.type)}
                  className="mt-4 bg-[#1F2A6B] text-white hover:bg-[#162055]"
                >
                  <Download className="h-4 w-4" aria-hidden />
                  {downloading === item.type ? "Exporting..." : item.title}
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Metrics + Distributions */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="mb-3 text-sm font-bold text-[#1F2A6B] sm:text-base">
            {rCopy.monthlyTableTitle}
          </h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#EEF4FF] font-bold text-[#1F2A6B]">
                <tr>
                  <th className="px-3 py-2">Month</th>
                  <th className="px-3 py-2 text-right">New Users</th>
                  <th className="px-3 py-2 text-right">New Grievances</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.monthlyActivity || []).map((row) => (
                  <tr key={row.month_key}>
                    <td className="px-3 py-2 font-medium text-slate-800">{row.label}</td>
                    <td className="px-3 py-2 text-right font-bold text-[#1F4BB8]">{row.users}</td>
                    <td className="px-3 py-2 text-right font-bold text-[#1E9E4A]">
                      {row.grievances}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600 sm:grid-cols-2">
            <p>
              Guest OTP Grievances: <strong className="text-slate-900">{gm.guest_otp ?? 0}</strong>
            </p>
            <p>
              Account Grievances:{" "}
              <strong className="text-slate-900">{gm.account_verified ?? 0}</strong>
            </p>
          </div>
        </div>

        <CategoryBarsChart
          rows={(data.businessesByState || []).map((r) => ({
            category: r.state,
            count: r.count,
          }))}
          title={rCopy.byStateTitle}
          emptyText={ap.overview.noData}
        />
      </div>

      <CategoryBarsChart
        rows={(data.contactsBySubject || []).map((r) => ({
          category: r.subject,
          count: r.count,
        }))}
        title={rCopy.bySubjectTitle}
        emptyText={ap.overview.noData}
      />
    </div>
  );
}
