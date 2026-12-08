import { getJson, postJson } from "@/lib/api";

export async function sendGrievanceOtp({ email, fullName }) {
  return postJson("/api/grievances/send-otp", {
    email,
    fullName,
  });
}

export async function verifyGrievanceOtp({ email, otp }) {
  return postJson("/api/grievances/verify-otp", {
    email,
    otp,
  });
}

export async function submitGrievance(payload) {
  return postJson("/api/grievances", {
    fullName: payload.fullName,
    email: payload.email,
    mobile: payload.mobile || "",
    certificateId: payload.certificateId || "",
    category: payload.category,
    message: payload.message,
    emailVerificationToken: payload.emailVerificationToken || "",
  });
}

export async function fetchGrievances({ page = 1, limit = 20, search = "", status = "" } = {}) {
  return getJson("/api/grievances", {
    page,
    limit,
    search,
    status: status && status !== "ALL" ? status : "",
  });
}
