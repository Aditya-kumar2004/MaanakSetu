import { createFileRoute } from "@tanstack/react-router";
import { AuditLogsView } from "@/components/admin/AuditLogsView";

export const Route = createFileRoute("/admin/audit-logs")({
  component: AdminAuditLogsPage,
});

function AdminAuditLogsPage() {
  return <AuditLogsView />;
}
