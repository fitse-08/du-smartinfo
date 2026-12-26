import { useEffect, useMemo, useState } from "react";
import { Alert, Form, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import { listUnits } from "../../api/client.js";

export default function DirectoryPage() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    listUnits()
      .then(setUnits)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return units;
    return units.filter((u) => u.name.toLowerCase().includes(needle));
  }, [units, query]);

  return (
    <>
      <h1>Departments and offices</h1>
      <p className="text-muted">
        Browse departments and offices that currently have published updates.
      </p>
      <Form.Group className="my-3" controlId="directory-search">
        <Form.Label className="visually-hidden">Find a department or office</Form.Label>
        <Form.Control
          placeholder="Find a department or office..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </Form.Group>

      {loading && (
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading</span>
        </Spinner>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      {!loading && !error && filtered.length === 0 && (
        <Alert variant="light" className="border text-muted">
          No department or office currently has matching published updates.
        </Alert>
      )}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
        {filtered.map((u) => (
          <div className="col" key={u.id}>
            <Link className="unit-card" to={`/units/${encodeURIComponent(u.id)}`}>
              <b>{u.name}</b>
              <span className="small text-muted">
                {u.updates} published {u.updates === 1 ? "update" : "updates"}
              </span>
            </Link>
          </div>
        ))}
      </div>
    </>
  );
}
