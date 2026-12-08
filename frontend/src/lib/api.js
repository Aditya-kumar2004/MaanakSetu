const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function getAuthHeaders() {
  try {
    const token =
      typeof window !== "undefined" ? window.localStorage.getItem("maanaksetu-token") : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function postJson(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Request failed. Please try again.");
  }
  return data;
}

export async function getJson(path, params) {
  const query = new URLSearchParams();
  if (params && typeof params === "object") {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        query.set(key, String(value).trim());
      }
    }
  }
  const qs = query.toString();
  const url = qs ? `${API_BASE}${path}?${qs}` : `${API_BASE}${path}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      ...getAuthHeaders(),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Request failed. Please try again.");
  }
  return data;
}
