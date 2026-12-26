export function matchUnit(unit, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [unit.name, unit.college, ...(unit.aliases || [])]
    .filter(Boolean)
    .some((t) => String(t).toLowerCase().includes(q));
}