import { useEffect, useState } from "react";
import { Alert, Spinner } from "react-bootstrap";
import { listApproved } from "../../api/client.js";

export default function Home() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    listApproved()
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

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
      <h1>What do you want to know about Dilla University?</h1>
      <div className="row row-cols-1 row-cols-md-2 row-cols-lg-4 g-3 mt-2">
        {items.map((i) => (
          <div className="col" key={i.id}>
            <div className="card h-100 p-3">
              <b>{i.title}</b>
              <div className="text-muted small">{i.date}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}