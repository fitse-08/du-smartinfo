import { listPublicDocuments, listPublicUnits, request } from "./ragApi.js";

export async function listApproved({ unit = "", category = "" } = {}) {
  return listPublicDocuments({ unit, category });
}

export async function listUnits() {
  return listPublicUnits();
}

export async function getUnit(id) {
  const decoded = decodeURIComponent(id);
  const items = await listPublicDocuments({ unit: decoded });
  return {
    id: decoded,
    name: decoded,
    items,
  };
}

export async function getCurrentUser() {
  return request("/auth/me/", {}, 15000);
}

export async function registerStaff(payload) {
  return request("/auth/register/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function login(identifier, password) {
  return request("/auth/login/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
}

export async function logout() {
  return request("/auth/logout/", { method: "POST" });
}
