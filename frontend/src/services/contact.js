import { getJson, postJson } from "@/lib/api";

export async function submitContactMessage(payload) {
  return postJson("/api/contact", {
    fullName: payload.fullName,
    email: payload.email,
    mobile: payload.mobile || "",
    subject: payload.subject,
    message: payload.message,
  });
}

export async function fetchContactMessages() {
  return getJson("/api/contact");
}
