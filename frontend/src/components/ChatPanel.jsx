import { useEffect, useRef, useState } from "react";
import { Alert, Button, Form, Spinner } from "react-bootstrap";
import { askQuestion } from "../api/ragApi.js";

function Debug({ result }) {
  const hits = result.debug || [];
  return (
    <details className="mt-2 small">
      <summary>
        Retrieved passages (status: {result.status}, best score: {result.best_score})
      </summary>
      {hits.length === 0 && <div className="text-muted mt-1">No published passages matched.</div>}
      {hits.map((d, i) => (
        <div className="debug-hit" key={i}>
          <b>{d.score}</b> · {d.unit} · {d.title}
          <div className="text-muted">{d.text.slice(0, 300)}</div>
        </div>
      ))}
    </details>
  );
}

function Message({ m, showDebug }) {
  if (m.role === "user") return <div className="chat-msg user">{m.text}</div>;
  if (m.role === "error") {
    return (
      <Alert variant="danger" className="my-2">
        {m.text}
      </Alert>
    );
  }
  const r = m.result;
  return (
    <div className="chat-msg bot">
      <div style={{ whiteSpace: "pre-wrap" }}>{r.answer}</div>
      {r.status === "refused" && r.nearest_unit && (
        <div className="small mt-2 text-muted">
          {showDebug
            ? `Closest information was from ${r.nearest_unit}, but the match was too weak.`
            : `For official guidance, consider checking with ${r.nearest_unit}.`}
        </div>
      )}
      {r.sources.length > 0 && (
        <div className="mt-2">
          <div className="small text-muted mb-1">Sources:</div>
          {r.sources.map((s, i) => (
            <span className="source-chip" key={i} title={s.snippet}>
              {s.unit}: {s.title}
              {s.start_date || s.end_date
                ? ` (${s.start_date || "Any"} – ${s.end_date || "Open"})`
                : ""}
            </span>
          ))}
        </div>
      )}
      {showDebug && <Debug result={r} />}
    </div>
  );
}

export default function ChatPanel({
  showDebug = false,
  emptyText = "Ask a question about published Dilla University updates.",
  placeholder = "Ask about registration, transcripts, admissions, schedules...",
  suggestions = [],
  compact = false,
}) {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const sendQuestion = async (raw) => {
    const q = raw.trim();
    if (!q || busy) return;
    setQuestion("");
    setMessages((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const result = await askQuestion(q, { debug: showDebug });
      setMessages((m) => [...m, { role: "bot", result }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "error", text: err.message }]);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    sendQuestion(question);
  };

  return (
    <div>
      <div className={`chat-log${compact ? " chat-log-compact" : ""}`} aria-live="polite">
        {messages.length === 0 && (
          <div className="p-2">
            <p className="text-muted mb-2">{emptyText}</p>
            {suggestions.length > 0 && (
              <div className="d-flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    type="button"
                    key={s}
                    className="suggestion-chip"
                    onClick={() => sendQuestion(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((m, i) => (
          <Message key={i} m={m} showDebug={showDebug} />
        ))}
        {busy && (
          <div className="chat-msg bot">
            <Spinner size="sm" animation="border" className="me-2" />
            Checking published updates...
          </div>
        )}
        <div ref={endRef} />
      </div>
      <Form onSubmit={submit} className="d-flex gap-2 mt-2">
        <Form.Control
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={placeholder}
          aria-label="Your question"
          maxLength={500}
          disabled={busy}
        />
        <Button type="submit" disabled={busy || !question.trim()}>
          Ask
        </Button>
      </Form>
    </div>
  );
}
