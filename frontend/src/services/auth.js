import { useEffect, useState } from "react";
import { getJson, patchJson, postJson } from "@/lib/api";

const TOKEN_KEY = "maanaksetu-token";
const USER_KEY = "maanaksetu-user";
const AUTH_CHANGE_EVENT = "maanaksetu-auth-change";

function emitAuthChange() {
  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
    }
  } catch {
    // Ignore storage/window restrictions
  }
}

export const roles = [
  { id: "business", label: "Business" },
  { id: "officer", label: "Officer (LMO)" },
  { id: "gatc", label: "Test Centre (GATC)" },
  { id: "controller", label: "Controller (Approving Authority)" },
  { id: "admin", label: "Admin" },
];

function setStoredUser(user) {
  try {
    if (user) {
      window.localStorage.setItem(USER_KEY, JSON.stringify(user));
      emitAuthChange();
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function getPostLoginRoute(user) {
  const role = String(user?.role || "").toLowerCase();
  if (role === "admin") {
    if (user?.mustChangePassword) return { to: "/admin/profile" };
    const landing = user?.adminSettings?.defaultLandingRoute;
    if (
      landing &&
      ["/admin", "/admin/users", "/admin/grievances", "/admin/contact-messages"].includes(landing)
    ) {
      return { to: landing };
    }
    return { to: "/admin" };
  }
  return { to: "/dashboard/$role", params: { role: role || "business" } };
}

export async function login(input) {
  const data = await postJson("/api/auth/login", input);
  try {
    window.localStorage.setItem(TOKEN_KEY, data.token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    emitAuthChange();
  } catch {
    // Ignore storage restrictions
  }
  return data;
}

export async function fetchMe() {
  const data = await getJson("/api/auth/me");
  if (data?.user) {
    setStoredUser(data.user);
  }
  return data;
}

export async function changePassword({ currentPassword, newPassword }) {
  const data = await postJson("/api/auth/change-password", {
    currentPassword,
    newPassword,
  });
  const stored = getStoredAuth();
  if (stored.user) {
    setStoredUser({ ...stored.user, mustChangePassword: false });
  }
  return data;
}

export async function updateProfile(payload) {
  const data = await patchJson("/api/auth/profile", payload);
  await fetchMe();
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
    emitAuthChange();
  } catch {
    // Ignore storage restrictions
  }
}

export function useAuthSession() {
  const [auth, setAuth] = useState({ token: null, user: null });

  useEffect(() => {
    const sync = () => {
      setAuth(getStoredAuth());
    };
    sync();
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    ...auth,
    isAuthenticated: Boolean(auth.token && auth.user),
  };
}
