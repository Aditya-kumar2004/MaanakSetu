import { postJson } from "@/lib/api";

const TOKEN_KEY = "maanaksetu-token";
const USER_KEY = "maanaksetu-user";

export const roles = [
  { id: "business", label: "Business" },
  { id: "officer", label: "Officer (LMO)" },
  { id: "gatc", label: "Test Centre (GATC)" },
  { id: "admin", label: "Admin" },
];

export async function login(input) {
  const data = await postJson("/api/auth/login", input);
  try {
    window.localStorage.setItem(TOKEN_KEY, data.token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  } catch {
    // Ignore storage restrictions
  }
  return data;
}

export async function sendEmailOtp({ email, fullName }) {
  return postJson("/api/auth/send-email-otp", {
    email,
    fullName,
  });
}

export async function verifyEmailOtp({ email, otp }) {
  return postJson("/api/auth/verify-email-otp", {
    email,
    otp,
  });
}

export async function registerBusiness(data) {
  return postJson("/api/auth/register", {
    fullName: data.fullName,
    email: data.email,
    emailVerificationToken: data.emailVerificationToken,
    mobile: data.mobile,
    password: data.password,
    businessName: data.businessName,
    businessType: data.businessType,
    gst: data.gst || "",
    address: data.address,
    state: data.state,
    district: data.district,
    pin: data.pin,
  });
}

export async function sendForgotPasswordOtp({ email }) {
  return postJson("/api/auth/forgot-password/send-otp", { email });
}

export async function resetPasswordWithOtp({ email, otp, newPassword }) {
  return postJson("/api/auth/forgot-password/reset", {
    email,
    otp,
    newPassword,
  });
}

export function getStoredAuth() {
  try {
    const token = window.localStorage.getItem(TOKEN_KEY);
    const userRaw = window.localStorage.getItem(USER_KEY);
    return { token, user: userRaw ? JSON.parse(userRaw) : null };
  } catch {
    return { token: null, user: null };
  }
}

export function logout() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage restrictions
  }
}
