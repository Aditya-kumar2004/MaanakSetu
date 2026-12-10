import { createFileRoute } from "@tanstack/react-router";
import { ReportsView } from "@/components/admin/ReportsView";

export const Route = createFileRoute("/admin/reports")({
  component: AdminReportsPage,
});

function AdminReportsPage() {
  return <ReportsView />;
}
