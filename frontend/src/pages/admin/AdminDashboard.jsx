import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  ButtonGroup,
  Form,
  Modal,
  Spinner,
  Table,
} from "react-bootstrap";
import {
  listStaffRequests,
  updateStaffRequestStatus,
} from "../../api/ragApi.js";

const STATUS_BADGE = {
  approved: "success",
  pending: "warning",
  rejected: "danger",
};

export default function AdminDashboard() {
  const [staffRequests, setStaffRequests] = useState([]);
  const [staffFilter, setStaffFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    listStaffRequests({ status: staffFilter === "all" ? "" : staffFilter })
      .then((staffData) => {
        if (active) setStaffRequests(staffData);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [staffFilter, reload]);

  const handleApproveStaff = async (reqItem) => {
    setError("");
    setNotice("");
    try {
      await updateStaffRequestStatus(reqItem.id, "approved", "");
      setNotice(`Approved staff account for ${reqItem.full_name}.`);
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  };

  const openRejectModal = (item) => {
    setRejectTarget(item);
    setRejectReason(item.rejection_reason || "");
  };

  const confirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateStaffRequestStatus(
        rejectTarget.id,
        "rejected",
        rejectReason.trim(),
      );
      setNotice(`Rejected staff account request for ${rejectTarget.full_name}.`);
      setRejectTarget(null);
      setRejectReason("");
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const pendingStaffCount = staffRequests.filter(
    (s) => s.approval_status === "pending",
  ).length;

  return (
    <>
      <div className="mb-4">
        <h1 className="h2 mb-1">Superadmin dashboard</h1>
        <p className="text-muted mb-0">
          Review, approve, or reject staff registration requests. Approved department staff
          publish updates directly under their registered department.
        </p>
      </div>

      {error && (
        <Alert variant="danger" className="py-2 small">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert variant="success" className="py-2 small">
          {notice}
        </Alert>
      )}

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <ButtonGroup size="sm" aria-label="Filter staff requests">
          {["all", "pending", "approved", "rejected"].map((s) => (
            <Button
              key={s}
              variant={staffFilter === s ? "primary" : "outline-primary"}
              onClick={() => setStaffFilter(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Button>
          ))}
        </ButtonGroup>
        <span className="small text-muted">
          {staffRequests.length} request(s)
          {pendingStaffCount ? ` · ${pendingStaffCount} pending` : ""}
        </span>
      </div>

      {loading ? (
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading</span>
        </Spinner>
      ) : (
        <div className="table-responsive">
          <Table size="sm" hover className="align-middle">
            <thead>
              <tr>
                <th>Full name</th>
                <th>Department</th>
                <th>Staff ID</th>
                <th>Email</th>
                <th>Status</th>
                <th>Reason</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {staffRequests.map((s) => (
                <tr key={s.id}>
                  <td className="fw-semibold">{s.full_name}</td>
                  <td>{s.department}</td>
                  <td>
                    <code>{s.staff_id}</code>
                  </td>
                  <td className="small">{s.email}</td>
                  <td>
                    <Badge bg={STATUS_BADGE[s.approval_status] || "secondary"}>
                      {s.approval_status}
                    </Badge>
                  </td>
                  <td className="small text-muted">{s.rejection_reason || "—"}</td>
                  <td className="text-end text-nowrap">
                    {s.approval_status !== "approved" && (
                      <Button
                        size="sm"
                        variant="outline-success"
                        className="me-1"
                        onClick={() => handleApproveStaff(s)}
                      >
                        Approve
                      </Button>
                    )}
                    {s.approval_status !== "rejected" && (
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => openRejectModal(s)}
                      >
                        Reject
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {staffRequests.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-muted py-3 text-center">
                    No staff account requests match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      )}

      <Modal show={!!rejectTarget} onHide={() => setRejectTarget(null)} centered>
        <Form onSubmit={confirmReject}>
          <Modal.Header closeButton>
            <Modal.Title className="h6 mb-0">
              Reject staff request: {rejectTarget?.full_name || ""}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group controlId="reject-reason">
              <Form.Label>Rejection reason (optional, shown to applicant)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain why the request was rejected"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={() => setRejectTarget(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" size="sm" type="submit" disabled={busy}>
              {busy ? "Rejecting..." : "Confirm rejection"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  );
}
