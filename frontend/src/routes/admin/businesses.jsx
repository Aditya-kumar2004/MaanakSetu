import { createFileRoute } from "@tanstack/react-router";
import { BusinessesView } from "@/components/admin/BusinessesView";

export const Route = createFileRoute("/admin/businesses")({
  component: AdminBusinessesPage,
});

function AdminBusinessesPage() {
  return <BusinessesView />;
}
