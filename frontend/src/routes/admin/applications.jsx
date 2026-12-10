import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonView } from "@/components/admin/ComingSoonView";

export const Route = createFileRoute("/admin/applications")({
  component: AdminApplicationsComingSoon,
});

function AdminApplicationsComingSoon() {
  return <ComingSoonView moduleKey="applications" />;
}
