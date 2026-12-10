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

export async function fetchContactMessages({
  page = 1,
  limit = 20,
  search = "",
  status = "",
  subject = "",
  sort = "",
} = {}) {
  return getJson("/api/contact", {
    page,
    limit,
    search,
    status: status && status !== "ALL" ? status : "",
    subject: subject && subject !== "ALL" ? subject : "",
    sort: sort && sort !== "newest" ? sort : "",
  });
}
