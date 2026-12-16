export function matchUnit(unit, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [unit.name, unit.college, ...(unit.aliases || [])].some((t) => t.toLowerCase().includes(q));
}