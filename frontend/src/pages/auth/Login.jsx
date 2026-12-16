import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Form } from "react-bootstrap";
import { useAuth } from "../../auth/useAuth.js";

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError("Enter your username and password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const user = await signIn(form.username.trim(), form.password);
      navigate(`/${user.role}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto" style={{ maxWidth: 420 }}>
      <h1>Staff sign in</h1>
      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      <Form onSubmit={submit} noValidate>
        <Form.Group className="mb-3" controlId="username">
          <Form.Label>Username</Form.Label>
          <Form.Control name="username" value={form.username} onChange={change} autoComplete="username" />
        </Form.Group>
        <Form.Group className="mb-3" controlId="password">
          <Form.Label>Password</Form.Label>
          <Form.Control type="password" name="password" value={form.password} onChange={change} autoComplete="current-password" />
        </Form.Group>
        <Button type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</Button>
      </Form>
      <p className="mt-3 text-muted small">
        Prototype logins: registrar, cs, cafe or admin. Password: demo1234.
      </p>
    </div>
  );
}