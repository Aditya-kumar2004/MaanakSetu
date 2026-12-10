const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export class HttpError extends Error {
  constructor(status, message, data = null) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.data = data;
  }
}

function getAuthHeaders() {
  try {
    const token =
      typeof window !== "undefined" ? window.localStorage.getItem("maanaksetu-token") : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

function buildUrl(path, params) {
  const query = new URLSearchParams();
  if (params && typeof params === "object") {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        query.set(key, String(value).trim());
      }
    }
  }
  const qs = query.toString();
  return qs ? `${API_BASE}${path}?${qs}` : `${API_BASE}${path}`;
}

async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new HttpError(res.status, data.message || "Request failed. Please try again.", data);
  }
  return data;
}

export async function postJson(path, body) {
  return requestJson(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function patchJson(path, body) {
  return requestJson(`${API_BASE}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function deleteJson(path) {
  return requestJson(`${API_BASE}${path}`, {
    method: "DELETE",
  });
}

export async function getJson(path, params) {
  return requestJson(buildUrl(path, params), {
    method: "GET",
  });
}

export async function downloadFile(path, filename) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    headers: {
      ...getAuthHeaders(),
    },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new HttpError(res.status, data.message || "Download failed. Please try again.", data);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
