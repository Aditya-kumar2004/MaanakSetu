import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonView } from "@/components/admin/ComingSoonView";

export const Route = createFileRoute("/admin/instruments")({
  component: AdminInstrumentsComingSoon,
});

function AdminInstrumentsComingSoon() {
  return <ComingSoonView moduleKey="instruments" />;
}
