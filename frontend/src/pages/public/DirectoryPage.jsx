import { useEffect, useMemo, useState } from "react";
import { Alert, Button, ButtonGroup, Form, Spinner } from "react-bootstrap";
import { listUnits } from "../../api/client.js";
import { matchUnit } from "../../utils/matchUnit.js";
import UnitCard from "../../components/UnitCard.jsx";

const FILTERS = [
  ["all", "All"],
  ["department", "Departments"],
  ["office", "Offices and services"],
];

export default function DirectoryPage() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");

  useEffect(() => {
    listUnits()
      .then(setUnits)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const groups = useMemo(() => {
    const shown = units.filter((u) => (type === "all" || u.type === type) && matchUnit(u, query));
    const byGroup = {};
    shown.forEach((u) => {
      const key = u.type === "office" ? "Administration and services" : u.college;
      (byGroup[key] = byGroup[key] || []).push(u);
    });
    return Object.entries(byGroup).sort(([a], [b]) => a.localeCompare(b));
  }, [units, query, type]);

  return (
    <>
      <h1>Departments and offices</h1>
      <Form.Group className="my-3" controlId="directory-search">
        <Form.Label className="visually-hidden">Find a department or office</Form.Label>
        <Form.Control
          placeholder="Find a department or office..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </Form.Group>
      <ButtonGroup aria-label="Filter by type" className="mb-3">
        {FILTERS.map(([value, label]) => (
          <Button
            key={value}
            variant={type === value ? "primary" : "outline-primary"}
            onClick={() => setType(value)}
          >
            {label}
          </Button>
        ))}
      </ButtonGroup>

      {loading && (
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading</span>
        </Spinner>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      {!loading && !error && groups.length === 0 && (
        <p className="text-muted">No department or office matches your search.</p>
      )}
      {groups.map(([name, list]) => (
        <section key={name}>
          <h2 className="h5 mt-4">{name}</h2>
          <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3">
            {list.map((u) => (
              <div className="col" key={u.id}>
                <UnitCard unit={u} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="text-muted small mt-4">
        Is your department missing? Department staff can request an account to publish information.
      </p>
    </>
  );
}