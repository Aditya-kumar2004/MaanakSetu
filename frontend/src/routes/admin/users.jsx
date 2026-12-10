import { createFileRoute } from "@tanstack/react-router";
import { useAdminAuth } from "@/components/admin/AdminAuthContext";
import { UsersView } from "@/components/admin/UsersView";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const { user } = useAdminAuth();
  return <UsersView currentUserId={user?.id} />;
}
