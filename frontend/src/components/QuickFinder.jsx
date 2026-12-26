import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, ListGroup, Modal } from "react-bootstrap";
import { listUnits } from "../api/client.js";
import { matchUnit } from "../utils/matchUnit.js";

export default function QuickFinder({ show, onClose }) {
  const navigate = useNavigate();
  const [units, setUnits] = useState([]);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (show && units.length === 0) {
      listUnits().then(setUnits).catch(() => {});
    }
  }, [show, units.length]);

  const results = units.filter((u) => matchUnit(u, query)).slice(0, 6);

  const go = (unit) => {
    onClose();
    setQuery("");
    setIndex(0);
    navigate(`/units/${encodeURIComponent(unit.id)}`);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[index]) {
      go(results[index]);
    }
  };

  return (
    <Modal show={show} onHide={onClose} centered aria-labelledby="finder-title">
      <Modal.Body>
        <h2 id="finder-title" className="visually-hidden">Find a department or office</h2>
        <Form.Control
          autoFocus
          placeholder="Find a department or office..."
          aria-label="Find a department or office"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
        <ListGroup className="mt-2">
          {results.map((u, i) => (
            <ListGroup.Item action active={i === index} key={u.id} onClick={() => go(u)}>
              {u.name}
              <small className="ms-2">
                {u.updates} published {u.updates === 1 ? "update" : "updates"}
              </small>
            </ListGroup.Item>
          ))}
          {results.length === 0 && <ListGroup.Item>No match found.</ListGroup.Item>}
        </ListGroup>
      </Modal.Body>
    </Modal>
  );
}