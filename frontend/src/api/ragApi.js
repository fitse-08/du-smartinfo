const DEFAULT_TIMEOUT_MS = 90000;
const UPLOAD_TIMEOUT_MS = 180000;

function getCookie(name) {
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return "";
}

async function ensureCsrfCookie() {
  if (getCookie("csrftoken")) return;
  try {
    await fetch("/api/v1/auth/csrf/", { credentials: "include" });
  } catch {
    // Let the caller handle network errors cleanly on the actual request.
  }
}

export async function request(path, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const method = (options.method || "GET").toUpperCase();
  const isMutating = !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method);
  if (isMutating) {
    await ensureCsrfCookie();
  }

  const headers = { ...(options.headers || {}) };
  if (isMutating) {
    const csrf = getCookie("csrftoken");
    if (csrf) headers["X-CSRFToken"] = csrf;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`/api/v1${path}`, {
      credentials: "include",
      ...options,
      headers,
      signal: controller.signal,
    });
    if (res.status === 204) return null;
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(
        body.error?.message || body.detail || "Something went wrong. Please try again.",
      );
      err.code = body.error?.code;
      err.status = res.status;
      err.data = body.error || body;
      throw err;
    }
    return body;
  } catch (err) {
    if (err.name === "AbortError") {
      const timeoutErr = new Error(
        "The request took too long and timed out while waiting for the server to finish processing.",
        { cause: err },
      );
      timeoutErr.code = "timeout";
      throw timeoutErr;
    }
    if (err instanceof TypeError) {
      const netErr = new Error(
        "Could not reach the backend server. Confirm the Django backend is running on port 8000.",
        { cause: err },
      );
      netErr.code = "network_error";
      throw netErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const getRagStatus = () => request("/rag/status/", {}, 15000);

export const askQuestion = (question, { debug = false } = {}) =>
  request("/chat/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, debug }),
  });

export const listPublicDocuments = ({ unit = "", category = "" } = {}) => {
  const params = new URLSearchParams();
  if (unit) params.set("unit", unit);
  if (category) params.set("category", category);
  const query = params.toString() ? `?${params.toString()}` : "";
  return request(`/public/documents/${query}`, {}, 15000);
};

export const listPublicUnits = () => request("/public/units/", {}, 15000);

export function listDocuments({ category = "" } = {}) {
  const query = category ? `?${new URLSearchParams({ category })}` : "";
  return request(`/rag/documents/${query}`, {}, 15000);
}

export async function addDocument(
  {
    title,
    category,
    text = "",
    file = null,
    start_date = "",
    end_date = "",
    client_request_id = "",
  },
  { onProgress } = {},
) {
  await ensureCsrfCookie();
  const csrf = getCookie("csrftoken");

  const form = new FormData();
  form.append("title", title);
  form.append("category", category);
  if (start_date) form.append("start_date", start_date);
  if (end_date) form.append("end_date", end_date);
  if (client_request_id) form.append("client_request_id", client_request_id);
  if (file) form.append("file", file);
  else form.append("text", text);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/v1/rag/documents/", true);
    xhr.withCredentials = true;
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    if (csrf) xhr.setRequestHeader("X-CSRFToken", csrf);

    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
          onProgress({ phase: pct < 100 ? "uploading" : "processing", percent: pct });
        }
      };
      xhr.upload.onload = () => {
        onProgress({ phase: "processing", percent: 100 });
      };
    }

    xhr.onload = () => {
      let body;
      try {
        body = JSON.parse(xhr.responseText || "{}");
      } catch {
        body = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body);
        return;
      }
      const err = new Error(
        body.error?.message ||
          body.detail ||
          `Upload failed with status ${xhr.status}. Please try again.`,
      );
      err.code = body.error?.code;
      err.status = xhr.status;
      err.data = body.error || body;
      reject(err);
    };

    xhr.ontimeout = () => {
      const err = new Error(
        "The upload reached the server but document processing (text extraction or embedding) " +
          "took too long. Wait a moment before retrying—retrying with the same submission " +
          "will not create a duplicate update.",
      );
      err.code = "timeout";
      reject(err);
    };

    xhr.onerror = () => {
      const err = new Error(
        "Network error: could not reach the Django backend or PostgreSQL service. " +
          "Check that Django (port 8000) and the Vite proxy are running, then retry.",
      );
      err.code = "network_error";
      reject(err);
    };

    if (onProgress) onProgress({ phase: "uploading", percent: 0 });
    xhr.send(form);
  });
}

export const listStaffRequests = ({ status = "" } = {}) => {
  const query = status ? `?${new URLSearchParams({ status })}` : "";
  return request(`/admin/staff-requests/${query}`, {}, 15000);
};

export const updateStaffRequestStatus = (id, approval_status, rejection_reason = "") =>
  request(`/admin/staff-requests/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ approval_status, rejection_reason }),
  });
