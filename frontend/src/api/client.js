import { ITEMS, UNITS, USERS } from "./mock/data.js";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

async function http(path, options = {}) {
  const res = await fetch(`/api/v1${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error?.message || "Something went wrong. Please try again.");
  }
  return res.json();
}

const approvedItems = (unitId) =>
  ITEMS.filter((i) => i.unit === unitId && i.status === "approved");

export async function listApproved({ unit = "", kind = "" } = {}) {
  if (!USE_MOCK) return http(`/documents?${new URLSearchParams({ unit, kind })}`);
  await wait();
  return ITEMS.filter(
    (i) => i.status === "approved" && (!unit || i.unit === unit) && (!kind || i.kind === kind),
  );
}

export async function listUnits({ activeOnly = true } = {}) {
  if (!USE_MOCK) return http(`/units?active=${activeOnly}`);
  await wait();
  return UNITS.map((u) => ({ ...u, updates: approvedItems(u.id).length })).filter(
    (u) => !activeOnly || u.updates > 0,
  );
}

export async function getUnit(id) {
  if (!USE_MOCK) return http(`/units/${id}`);
  await wait();
  const unit = UNITS.find((u) => u.id === id);
  if (!unit) throw new Error("This department or office was not found.");
  return { ...unit, items: approvedItems(id) };
}

export async function login(username, password) {
  if (!USE_MOCK) {
    return http("/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
  }
  await wait();
  const user = USERS.find((u) => u.username === username && u.password === password);
  if (!user) throw new Error("Username or password is incorrect.");
  return { username: user.username, name: user.name, role: user.role, unit: user.unit };
}