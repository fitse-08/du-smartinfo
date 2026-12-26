import { useState } from "react";
import { Alert, Button, Card, Form } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.js";
import PasswordField from "../../components/PasswordField.jsx";

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState("");
  const [statusInfo, setStatusInfo] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setStatusInfo(null);
    if (!form.identifier.trim() || !form.password) {
      setError("Enter your email or staff ID and password.");
      return;
    }
    setBusy(true);
    try {
      const user = await signIn(form.identifier.trim(), form.password);
      navigate(`/${user.role}`);
    } catch (err) {
      if (err.code === "pending_approval") {
        setStatusInfo({ variant: "warning", title: "Pending Approval", message: err.message });
      } else if (err.code === "account_rejected") {
        setStatusInfo({ variant: "danger", title: "Request Rejected", message: err.message });
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto py-3" style={{ maxWidth: 460 }}>
      <Card className="p-4 border-success-subtle shadow-sm" style={{ borderRadius: 14 }}>
        <h1 className="h3 mb-1">Staff sign in</h1>
        <p className="text-muted small mb-3">
          Private staff portal. Approved department staff and superadmins may sign in below.
        </p>

        {statusInfo && (
          <Alert variant={statusInfo.variant} role="alert">
            <div className="fw-semibold">{statusInfo.title}</div>
            <div className="small mt-1">{statusInfo.message}</div>
          </Alert>
        )}
        {error && (
          <Alert variant="danger" role="alert">
            {error}
          </Alert>
        )}

        <Form onSubmit={submit} noValidate>
          <Form.Group className="mb-3" controlId="identifier">
            <Form.Label>Email, Staff ID, or Username</Form.Label>
            <Form.Control
              name="identifier"
              value={form.identifier}
              onChange={change}
              autoComplete="username"
              placeholder="e.g. staff@du.edu.et or DU-1234"
            />
          </Form.Group>

          <PasswordField
            controlId="login-password"
            label="Password"
            name="password"
            value={form.password}
            onChange={change}
            autoComplete="current-password"
          />

          <Button type="submit" className="w-100" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </Button>
        </Form>

        <div className="mt-3 text-center small text-muted">
          Need a department staff account?{" "}
          <Link to="/register">Request staff registration</Link>
        </div>
      </Card>
    </div>
  );
}
