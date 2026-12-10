import { createFileRoute } from "@tanstack/react-router";
import { GrievancesAdminView } from "@/components/admin/GrievancesAdminView";

export const Route = createFileRoute("/admin/grievances")({
  component: AdminGrievancesPage,
});

function AdminGrievancesPage() {
  return <GrievancesAdminView />;
}
