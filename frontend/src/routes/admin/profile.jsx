import { createFileRoute } from "@tanstack/react-router";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { ProfileSecurityView } from "@/components/admin/ProfileSecurityView";

export const Route = createFileRoute("/admin/profile")({
  component: AdminProfilePage,
});

function AdminProfilePage() {
  const { user, refreshUser } = useAdminAuth();
  return <ProfileSecurityView user={user} onPasswordChanged={refreshUser} />;
}
