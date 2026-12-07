import { createFileRoute } from "@tanstack/react-router";
import { NotFoundPage } from "@/components/common/NotFoundPage";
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
  const { page } = Route.useParams();
  const renderPage = INFO_PAGES[page];
  if (renderPage) {
    return renderPage();
  }
  return <NotFoundPage />;
}
