import { createFileRoute } from "@tanstack/react-router";
import { ContactPage } from "@/components/sections/ContactPage";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Us – MaanakSetu" },
      {
        name: "description",
        content:
          "Get in touch with the MaanakSetu team for queries related to registration, verification, certificates or technical support.",
      },
      { property: "og:title", content: "Contact Us – MaanakSetu" },
      {
        property: "og:description",
        content:
          "Get in touch with the MaanakSetu team for queries related to registration, verification, certificates or technical support.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContactPage,
});
