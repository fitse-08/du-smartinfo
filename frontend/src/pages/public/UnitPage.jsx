import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Badge, Card, Spinner } from "react-bootstrap";
import { getUnit } from "../../api/client.js";

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString();
}

function formatAvailability(startDate, endDate) {
  if (!startDate && !endDate) return "Availability dates: ongoing";
  if (startDate && !endDate) return `Available from ${formatDate(startDate)}`;
  if (!startDate && endDate) return `Available until ${formatDate(endDate)}`;
  return `Availability dates: ${formatDate(startDate)} – ${formatDate(endDate)}`;
}

export default function UnitPage() {
  const { id } = useParams();
  const [unit, setUnit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getUnit(id)
      .then((u) => {
        if (active) {
          setUnit(u);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <Spinner animation="border" role="status">
        <span className="visually-hidden">Loading</span>
      </Spinner>
    );
  }
  if (error) return <Alert variant="danger">{error}</Alert>;

  return (
    <>
      <p>
        <Link to="/departments">Back to departments and offices</Link>
      </p>
      <h1>{unit.name}</h1>
      <p className="text-muted">Published updates currently within their availability dates.</p>

      {unit.items.length === 0 ? (
        <Alert variant="light" className="border text-muted">
          No published updates are currently available for this unit.
        </Alert>
      ) : (
        <div className="row row-cols-1 row-cols-md-2 g-3">
          {unit.items.map((item) => (
            <div className="col" key={item.id}>
              <Card className="h-100 du-doc-card">
                <Card.Body className="d-flex flex-column gap-2">
                  <div className="d-flex flex-wrap gap-2">
                    <Badge bg="success">{item.category || "Announcements"}</Badge>
                  </div>
                  <Card.Title as="h2" className="h6 mb-0">
                    {item.title}
                  </Card.Title>
                  <div className="small text-muted mt-auto pt-2">
                    <div>{formatAvailability(item.start_date, item.end_date)}</div>
                    <div>Published {formatDate(item.created_at)}</div>
                  </div>
                </Card.Body>
              </Card>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
