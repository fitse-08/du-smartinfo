import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Badge, Card, Spinner } from "react-bootstrap";
import { getUnit } from "../../api/client.js";

export default function UnitPage() {
  const { id } = useParams();
  const [unit, setUnit] = useState(null);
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
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!unit || unit.id !== id) {
    return (
      <Spinner animation="border" role="status">
        <span className="visually-hidden">Loading</span>
      </Spinner>
    );
  }

  return (
    <>
      <p><Link to="/departments">Back to departments and offices</Link></p>
      <h1>{unit.name}</h1>
      <p className="text-muted">{unit.type === "office" ? "Office or service" : unit.college}</p>
      <Card className="mb-4">
        <Card.Body>
          <Card.Title as="h2" className="h5">Contact</Card.Title>
          <div>{unit.contact.place}</div>
          <div>{unit.contact.phone}</div>
          <div>{unit.contact.email}</div>
        </Card.Body>
      </Card>
      <h2 className="h5">Latest approved information</h2>
      <div className="row row-cols-1 row-cols-md-2 g-3">
        {unit.items.map((i) => (
          <div className="col" key={i.id}>
            <Card className="h-100">
              <Card.Body>
                <Badge bg="success" className="mb-2">{i.kind}</Badge>
                <Card.Title as="h3" className="h6">{i.title}</Card.Title>
                <Card.Text>{i.body}</Card.Text>
                <small className="text-muted">Approved by {unit.name}, {i.date}</small>
              </Card.Body>
            </Card>
          </div>
        ))}
      </div>
    </>
  );
}