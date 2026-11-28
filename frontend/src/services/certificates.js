import { certificates } from "@/data/mock";

// Mock service. Replace with a call to the Node/Express API later.
export async function verifyCertificate(id) {
  await new Promise((r) => setTimeout(r, 180));
  const key = id.trim().toUpperCase();
  return certificates.find((c) => c.id === key) ?? null;
}
