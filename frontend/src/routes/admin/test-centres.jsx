import { createFileRoute } from "@tanstack/react-router";
import { StaffAndCentresView } from "@/components/admin/StaffAndCentresView";

export const Route = createFileRoute("/admin/test-centres")({
  component: AdminTestCentresPage,
});

function AdminTestCentresPage() {
  return <StaffAndCentresView />;
}
