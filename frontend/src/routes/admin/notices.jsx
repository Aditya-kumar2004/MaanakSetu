import { createFileRoute } from "@tanstack/react-router";
import { NoticesAdminView } from "@/components/admin/NoticesAdminView";

export const Route = createFileRoute("/admin/notices")({
  component: AdminNoticesPage,
});

function AdminNoticesPage() {
  return <NoticesAdminView />;
}
