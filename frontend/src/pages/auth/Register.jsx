import { useState } from "react";
import { Alert, Button, Card, Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { registerStaff } from "../../api/client.js";
import PasswordField from "../../components/PasswordField.jsx";

const FULL_NAME_REGEX = /^[\p{L}\s]+$/u;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM = {
  full_name: "",
  department: "",
  staff_id: "",
  email: "",
  password: "",
  confirm_password: "",
};

export default function Register() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submittedRequest, setSubmittedRequest] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const errs = {};
    const name = form.full_name.trim().replace(/\s+/g, " ");
    if (!name || name.length < 2 || !FULL_NAME_REGEX.test(name)) {
      errs.full_name =
        "Full name must contain alphabetic letters and spaces only (no numbers or punctuation).";
    }
    if (!form.department.trim()) {
      errs.department = "Department or office is required.";
    }
    if (!form.staff_id.trim() || form.staff_id.trim().length < 2) {
      errs.staff_id = "Enter a valid staff ID.";
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    if (form.password.length < 8) {
      errs.password = "Password must be at least 8 characters long.";
    }
    if (form.confirm_password !== form.password) {
      errs.confirm_password = "Passwords do not match.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    setBusy(true);
    try {
      const res = await registerStaff({
        full_name: form.full_name.trim().replace(/\s+/g, " "),
        department: form.department.trim(),
        staff_id: form.staff_id.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirm_password: form.confirm_password,
      });
      setSubmittedRequest(res);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (submittedRequest) {
    return (
      <div className="mx-auto py-3" style={{ maxWidth: 520 }}>
        <Card className="p-4 border-warning-subtle shadow-sm" style={{ borderRadius: 14 }}>
          <h1 className="h4 mb-2">Registration submitted — Pending approval</h1>
          <Alert variant="warning" className="mb-3">
            <div className="fw-semibold">Status: Pending superadmin approval</div>
            <div className="small mt-1">{submittedRequest.message}</div>
          </Alert>
          {submittedRequest.request && (
            <div className="small text-muted mb-3">
              <div>
                <b>Name:</b> {submittedRequest.request.full_name}
              </div>
              <div>
                <b>Department:</b> {submittedRequest.request.department}
              </div>
              <div>
                <b>Staff ID:</b> {submittedRequest.request.staff_id}
              </div>
              <div>
                <b>Email:</b> {submittedRequest.request.email}
              </div>
            </div>
          )}
          <div className="d-flex flex-wrap gap-2">
            <Link to="/login" className="btn btn-primary btn-sm">
              Go to staff sign in
            </Link>
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={() => setSubmittedRequest(null)}
            >
              Submit another request
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto py-3" style={{ maxWidth: 520 }}>
      <Card className="p-4 border-success-subtle shadow-sm" style={{ borderRadius: 14 }}>
        <h1 className="h3 mb-1">Staff registration</h1>
        <p className="text-muted small mb-3">
          Submit your details to request department staff access. Accounts remain pending
          until reviewed and approved by the superadmin.
        </p>

        {error && (
          <Alert variant="danger" role="alert">
            {error}
          </Alert>
        )}

        <Form onSubmit={submit} noValidate>
          <Form.Group className="mb-3" controlId="full_name">
            <Form.Label>Full name *</Form.Label>
            <Form.Control
              name="full_name"
              value={form.full_name}
              onChange={change}
              placeholder="Letters and spaces only"
              isInvalid={!!fieldErrors.full_name}
              autoComplete="name"
            />
            <Form.Control.Feedback type="invalid">
              {fieldErrors.full_name}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3" controlId="department">
            <Form.Label>Department or office *</Form.Label>
            <Form.Control
              name="department"
              value={form.department}
              onChange={change}
              placeholder="e.g. Office of the Registrar"
              isInvalid={!!fieldErrors.department}
            />
            <Form.Control.Feedback type="invalid">
              {fieldErrors.department}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3" controlId="staff_id">
            <Form.Label>Staff ID *</Form.Label>
            <Form.Control
              name="staff_id"
              value={form.staff_id}
              onChange={change}
              placeholder="Unique staff identifier"
              isInvalid={!!fieldErrors.staff_id}
            />
            <Form.Control.Feedback type="invalid">
              {fieldErrors.staff_id}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3" controlId="email">
            <Form.Label>Email *</Form.Label>
            <Form.Control
              type="email"
              name="email"
              value={form.email}
              onChange={change}
              placeholder="name@du.edu.et"
              isInvalid={!!fieldErrors.email}
              autoComplete="email"
            />
            <Form.Control.Feedback type="invalid">
              {fieldErrors.email}
            </Form.Control.Feedback>
          </Form.Group>

          <PasswordField
            controlId="register-password"
            label="Password *"
            name="password"
            value={form.password}
            onChange={change}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            showStrength
            isInvalid={!!fieldErrors.password}
            feedback={fieldErrors.password}
          />

          <PasswordField
            controlId="confirm_password"
            label="Confirm password *"
            name="confirm_password"
            value={form.confirm_password}
            onChange={change}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            isInvalid={!!fieldErrors.confirm_password}
            feedback={fieldErrors.confirm_password}
          />

          <Button type="submit" className="w-100" disabled={busy}>
            {busy ? "Submitting request..." : "Request staff account"}
          </Button>
        </Form>

        <div className="mt-3 text-center small text-muted">
          Already have an approved account? <Link to="/login">Sign in</Link>
        </div>
      </Card>
    </div>
  );
}
