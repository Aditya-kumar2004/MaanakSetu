import { createFileRoute, Link } from "@tanstack/react-router";
import { Construction } from "lucide-react";
import { ContactPage } from "@/components/sections/ContactPage";
import { FaqSection } from "@/components/sections/FaqSection";
import {
  AboutInfoPage,
  FeedbackPage,
  GrievancePage,
  HelpInfoPage,
  HowItWorksInfoPage,
  LegalInfoPage,
  ServicesInfoPage,
  VerifyInfoPage,
} from "@/components/sections/InfoSubpages";
import { NoticesPage } from "@/components/sections/NoticesPage";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";

const titles = {
  about: "About MaanakSetu",
  services: "Services",
  "how-it-works": "How It Works",
  verify: "Verify Certificate",
  notices: "Notices",
  contact: "Contact",
  faq: "FAQ",
  help: "Help",
  grievance: "Grievance",
  terms: "Terms and Conditions",
  privacy: "Privacy Policy",
  feedback: "Feedback",
};

export const Route = createFileRoute("/info/$page")({
  head: ({ params }) => {
    const t = titles[params.page] ?? "Page";
    return {
      meta: [
        { title: `${t} – MaanakSetu` },
        { name: "description", content: `${t} page of the MaanakSetu verification portal.` },
        { property: "og:title", content: `${t} – MaanakSetu` },
        { property: "og:description", content: `${t} page of the MaanakSetu verification portal.` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: InfoPage,
});

const INFO_PAGES = {
  about: () => <AboutInfoPage />,
  services: () => <ServicesInfoPage />,
  "how-it-works": () => <HowItWorksInfoPage />,
  verify: () => <VerifyInfoPage />,
  notices: () => <NoticesPage />,
  contact: () => <ContactPage />,
  faq: () => <FaqSection />,
  help: () => <HelpInfoPage />,
  grievance: () => <GrievancePage />,
  terms: () => <LegalInfoPage page="terms" />,
  privacy: () => <LegalInfoPage page="privacy" />,
  feedback: () => <FeedbackPage />,
};

function InfoPage() {
  const { t } = useSite();
  const { page } = Route.useParams();
  const renderPage = INFO_PAGES[page];
  if (renderPage) {
    return renderPage();
  }
  const title = titles[page] ?? "Page";
  return (
    <section className="mx-auto max-w-3xl px-4 py-24 text-center">
      <Construction className="mx-auto h-12 w-12 text-saffron" aria-hidden />
      <h1 className="mt-4 text-3xl font-bold text-navy">{title}</h1>
      <p className="mt-3 text-muted-foreground">{t.subpages.notFound.desc}</p>
      <Button asChild variant="saffron" className="mt-6">
        <Link to="/">{t.subpages.notFound.backHome}</Link>
      </Button>
    </section>
  );
}
