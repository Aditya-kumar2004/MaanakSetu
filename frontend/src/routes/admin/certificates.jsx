import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonView } from "@/components/admin/ComingSoonView";

export const Route = createFileRoute("/admin/certificates")({
  component: AdminCertificatesComingSoon,
});

function AdminCertificatesComingSoon() {
  return <ComingSoonView moduleKey="certificates" />;
}
