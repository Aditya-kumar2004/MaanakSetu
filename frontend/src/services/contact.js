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

export async function fetchContactMessages({ page = 1, limit = 20, search = "" } = {}) {
  return getJson("/api/contact", { page, limit, search });
}
