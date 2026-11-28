import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/sections/Hero";
import { QuickActions } from "@/components/sections/QuickActions";
import { VerifyStrip } from "@/components/sections/VerifyStrip";
import {
  About,
  Faq,
  HowItWorks,
  NoticesDownloads,
  QrSecurity,
  Services,
  Stats,
  WhoUses,
} from "@/components/sections/Content";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MaanakSetu – Online Verification of Weighing & Measuring Instruments" },
      {
        name: "description",
        content:
          "Register, verify and certify weighing and measuring instruments online with QR-verified certificates.",
      },
      { property: "og:title", content: "MaanakSetu – Trust in Every Measurement" },
      {
        property: "og:description",
        content:
          "Paperless, trackable verification of weighing and measuring instruments for Legal Metrology.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <Hero />
      <QuickActions />
      <VerifyStrip />
      <About />
      <HowItWorks />
      <Services />
      <WhoUses />
      <Stats />
      <NoticesDownloads />
      <QrSecurity />
      <Faq />
    </>
  );
}
