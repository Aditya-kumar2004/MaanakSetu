import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonView } from "@/components/admin/ComingSoonView";

export const Route = createFileRoute("/admin/inspections")({
  component: AdminInspectionsComingSoon,
});

function AdminInspectionsComingSoon() {
  return <ComingSoonView moduleKey="inspections" />;
}
