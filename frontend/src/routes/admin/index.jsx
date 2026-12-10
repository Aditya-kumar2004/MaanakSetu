import { createFileRoute } from "@tanstack/react-router";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { OverviewView } from "@/components/admin/OverviewView";

export const Route = createFileRoute("/admin/")({
  component: AdminOverviewPage,
});

function AdminOverviewPage() {
  const { user } = useAdminAuth();
  return <OverviewView user={user} />;
}
