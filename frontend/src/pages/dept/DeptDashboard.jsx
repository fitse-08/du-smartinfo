import { useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, Card, Form, ProgressBar, Spinner, Table } from "react-bootstrap";
import { addDocument, listDocuments } from "../../api/ragApi.js";
import { useAuth } from "../../auth/useAuth.js";

const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md", ".png", ".jpg", ".jpeg", ".webp"];

const CATEGORY_OPTIONS = [
  {
    value: "News",
    label: "News",
    hint: "Reports about university developments or achievements.",
  },
  {
    value: "Events",
    label: "Events",
    hint: "Activities with dates, times, and locations when known.",
  },
  {
    value: "Announcements",
    label: "Announcements",
    hint: "Official notices, deadlines, instructions, or service changes.",
  },
];

function getExt(name = "") {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString();
}

function makeRequestId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function DeptDashboard() {
  const { user } = useAuth();
  const registeredUnit = user?.unit || "";

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [form, setForm] = useState({
    title: "",
    category: "Announcements",
    start_date: "",
    end_date: "",
    text: "",
  });
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Stable request ID per submission attempt so retries after a timeout
  // never create duplicate published updates.
  const requestIdRef = useRef(makeRequestId());

  useEffect(() => {
    let active = true;
    listDocuments()
      .then((data) => {
        if (active) setDocs(data);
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
  }, [reload]);

  const resetAttemptId = () => {
    requestIdRef.current = makeRequestId();
  };

  const change = (e) => {
    resetAttemptId();
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e) => {
    setError("");
    resetAttemptId();
    const picked = e.target.files[0] || null;
    if (!picked) {
      setFile(null);
      return;
    }
    const ext = getExt(picked.name);
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      setFile(null);
      setFileKey((k) => k + 1);
      setError(`Unsupported file type "${ext || "unknown"}". Use ${ACCEPTED_EXTENSIONS.join(", ")}.`);
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      setFile(null);
      setFileKey((k) => k + 1);
      setError("The file must be smaller than 10 MB.");
      return;
    }
    setFile(picked);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (form.start_date && form.end_date && form.start_date > form.end_date) {
      setError("Start date cannot be after the end date.");
      return;
    }
    if (!file && form.text.trim().length < 50) {
      setError("Choose a file, or paste at least 50 characters of text.");
      return;
    }

    setBusy(true);
    setUploadProgress({ phase: "uploading", percent: 0 });
    try {
      const created = await addDocument(
        {
          title: form.title.trim(),
          category: form.category,
          start_date: form.start_date,
          end_date: form.end_date,
          text: form.text.trim(),
          file,
          client_request_id: requestIdRef.current,
        },
        {
          onProgress: (state) => setUploadProgress(state),
        },
      );
      setNotice(
        created.duplicate
          ? `"${created.title}" was already published (${created.chunks} chunks). No duplicate was created.`
          : `Published "${created.title}" under ${created.unit} (${created.category}) — ${created.chunks} chunks indexed.`,
      );
      setForm({
        title: "",
        category: "Announcements",
        start_date: "",
        end_date: "",
        text: "",
      });
      setFile(null);
      setFileKey((k) => k + 1);
      resetAttemptId();
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setUploadProgress(null);
    }
  };

  const selectedCategoryHint =
    CATEGORY_OPTIONS.find((c) => c.value === form.category)?.hint || "";

  return (
    <>
      <div className="mb-4">
        <h1 className="h2 mb-1">Department dashboard</h1>
        <p className="text-muted mb-0">
          Signed in as <b>{user?.name}</b>
          {registeredUnit ? ` · ${registeredUnit}` : ""}
          {user?.staff_id ? ` (${user.staff_id})` : ""}. Updates you publish appear
          immediately under your registered department according to their availability dates.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <Card className="p-3 shadow-sm" style={{ borderRadius: 12 }}>
            <h2 className="h5 mb-3">Publish an update</h2>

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

            <Form onSubmit={submit} noValidate>
              <Form.Group className="mb-2" controlId="dept-unit-readonly">
                <Form.Label>Department / office</Form.Label>
                <Form.Control
                  value={registeredUnit || "Not assigned"}
                  readOnly
                  disabled
                  aria-describedby="dept-unit-help"
                />
                <Form.Text id="dept-unit-help" className="text-muted">
                  Locked to your registered account department.
                </Form.Text>
              </Form.Group>

              <Form.Group className="mb-2" controlId="dept-title">
                <Form.Label>Title *</Form.Label>
                <Form.Control
                  name="title"
                  value={form.title}
                  onChange={change}
                  placeholder="e.g. Semester Two Registration Notice"
                  disabled={busy}
                />
              </Form.Group>

              <Form.Group className="mb-2" controlId="dept-category">
                <Form.Label>Category *</Form.Label>
                <Form.Select
                  name="category"
                  value={form.category}
                  onChange={change}
                  disabled={busy}
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Form.Select>
                <Form.Text className="text-muted">{selectedCategoryHint}</Form.Text>
              </Form.Group>

              <div className="row g-2">
                <Form.Group className="col-sm-6 mb-2" controlId="dept-start-date">
                  <Form.Label>Available from</Form.Label>
                  <Form.Control
                    type="date"
                    name="start_date"
                    value={form.start_date}
                    onChange={change}
                    disabled={busy}
                  />
                </Form.Group>
                <Form.Group className="col-sm-6 mb-2" controlId="dept-end-date">
                  <Form.Label>Available until (optional)</Form.Label>
                  <Form.Control
                    type="date"
                    name="end_date"
                    value={form.end_date}
                    onChange={change}
                    min={form.start_date || undefined}
                    disabled={busy}
                  />
                </Form.Group>
              </div>

              <Form.Group className="mb-2" controlId="dept-file">
                <Form.Label>
                  Upload file (.pdf, .docx, .txt, .md, .png, .jpg, .jpeg, .webp)
                </Form.Label>
                <Form.Control
                  key={fileKey}
                  type="file"
                  accept={ACCEPTED_EXTENSIONS.join(",")}
                  onChange={handleFileChange}
                  disabled={busy}
                />
                {file && (
                  <div className="small text-muted mt-1">
                    Selected: {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
                  </div>
                )}
              </Form.Group>

              <Form.Group className="mb-3" controlId="dept-text">
                <Form.Label>Or paste update text</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  name="text"
                  value={form.text}
                  onChange={change}
                  placeholder="At least 50 characters if no file is uploaded"
                  disabled={busy}
                />
              </Form.Group>

              {uploadProgress && (
                <div className="mb-3" aria-live="polite">
                  <div className="small text-muted mb-1">
                    {uploadProgress.phase === "uploading"
                      ? `Uploading file… ${uploadProgress.percent}%`
                      : "Processing document and generating search vectors… (first upload after restart may take longer)"}
                  </div>
                  <ProgressBar
                    now={uploadProgress.phase === "uploading" ? uploadProgress.percent : 100}
                    animated={uploadProgress.phase === "processing"}
                    striped={uploadProgress.phase === "processing"}
                    variant="success"
                  />
                </div>
              )}

              <Button type="submit" disabled={busy} className="w-100">
                {busy
                  ? uploadProgress?.phase === "uploading"
                    ? "Uploading…"
                    : "Processing & publishing…"
                  : "Publish update"}
              </Button>
            </Form>
          </Card>
        </div>

        <div className="col-lg-7">
          <h2 className="h5 mb-3">Your published updates ({docs.length})</h2>
          {loading ? (
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Loading</span>
            </Spinner>
          ) : docs.length === 0 ? (
            <Alert variant="light" className="border text-muted small">
              You have not published any updates yet.
            </Alert>
          ) : (
            <div className="table-responsive">
              <Table size="sm" hover className="align-middle">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Availability dates</th>
                    <th>Chunks</th>
                    <th>Visibility</th>
                  </tr>
                </thead>
                <tbody>
                  {docs.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <div className="fw-semibold">{d.title}</div>
                        <div className="small text-muted">{d.unit}</div>
                      </td>
                      <td className="small">{d.category || "Announcements"}</td>
                      <td className="small text-nowrap">
                        {formatDate(d.start_date)} – {d.end_date ? formatDate(d.end_date) : "Open"}
                      </td>
                      <td className="small">{d.chunks}</td>
                      <td>
                        <Badge bg={d.is_currently_valid ? "success" : "secondary"}>
                          {d.is_currently_valid ? "Visible" : "Outside dates"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
