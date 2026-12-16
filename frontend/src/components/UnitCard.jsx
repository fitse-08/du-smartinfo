import { Link } from "react-router-dom";

export default function UnitCard({ unit }) {
  return (
    <Link to={`/units/${unit.id}`} className="unit-card">
      <span className="badge text-bg-light align-self-start">
        {unit.type === "office" ? "Office" : "Department"}
      </span>
      <b>{unit.name}</b>
      <span className="text-muted small">
        {unit.updates} {unit.updates === 1 ? "update" : "updates"}
      </span>
    </Link>
  );
}