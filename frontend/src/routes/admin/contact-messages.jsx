import { createFileRoute } from "@tanstack/react-router";
import { ContactsAdminView } from "@/components/admin/ContactsAdminView";

export const Route = createFileRoute("/admin/contact-messages")({
  component: AdminContactsPage,
});

function AdminContactsPage() {
  return <ContactsAdminView />;
}
