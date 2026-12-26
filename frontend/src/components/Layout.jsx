import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Button, Container, Modal, Nav, Navbar } from "react-bootstrap";
import { useAuth } from "../auth/useAuth.js";
import ChatPanel from "./ChatPanel.jsx";
import QuickFinder from "./QuickFinder.jsx";
import logo from "../assets/dilla-logo.jpg";

const CHAT_SUGGESTIONS = [
  "How do I request an official transcript?",
  "What are the registration steps and deadlines?",
  "Which office handles student ID replacement?",
];

export default function Layout() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const isStaffArea = pathname.startsWith("/dept") || pathname.startsWith("/admin");
  const [finderOpen, setFinderOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const openChat = () => setChatOpen(true);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setFinderOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Navbar expand="lg" variant="dark" className="du-nav sticky-top">
        <Container>
          <Navbar.Brand as={Link} to="/" className="d-flex align-items-center gap-2">
            <img src={logo} alt="Dilla University logo" height="44" style={{ borderRadius: 6 }} />
            <span>DU SmartInfo</span>
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="main-nav" />
          <Navbar.Collapse id="main-nav">
            <Nav className="me-auto my-2 my-lg-0 gap-lg-1">
              <Nav.Link as={NavLink} to="/" end>
                Home
              </Nav.Link>
            </Nav>
            <div className="d-flex flex-wrap align-items-center gap-2 pb-2 pb-lg-0">
              <Button size="sm" className="du-nav-cta" onClick={openChat}>
                Ask SmartInfo
              </Button>
              <Button
                variant="outline-light"
                size="sm"
                className="du-nav-outline"
                onClick={() => setFinderOpen(true)}
              >
                Find (Ctrl+K)
              </Button>
              {user && isStaffArea && (
                <>
                  <Nav.Link as={NavLink} to={`/${user.role}`}>
                    My dashboard
                  </Nav.Link>
                  <Button
                    variant="outline-light"
                    size="sm"
                    className="du-nav-outline"
                    onClick={signOut}
                  >
                    Sign out
                  </Button>
                </>
              )}
            </div>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <main className="min-vh-100">
        <Container className="py-4 pb-5">
          <Outlet context={{ openChat }} />
        </Container>
      </main>

      <footer className="du-footer py-3 mt-4">
        <Container className="d-flex flex-wrap justify-content-between align-items-center gap-2 small text-muted">
          <span>Dilla University — Official SmartInfo Portal</span>
          <span>Short answers cited from published university updates.</span>
        </Container>
      </footer>

      <button
        type="button"
        className="du-chat-fab"
        onClick={openChat}
        aria-label="Open Ask SmartInfo chatbot"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>Ask SmartInfo</span>
      </button>

      <Modal
        show={chatOpen}
        onHide={() => setChatOpen(false)}
        size="lg"
        centered
        aria-labelledby="smartinfo-chat-title"
      >
        <Modal.Header closeButton>
          <Modal.Title id="smartinfo-chat-title" className="h5 mb-0">
            Ask SmartInfo Assistant
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="small text-muted mb-2">
            Answers are concise and cited from published Dilla University updates within
            their availability dates.
          </p>
          <ChatPanel
            suggestions={CHAT_SUGGESTIONS}
            emptyText="Ask a question about published Dilla University updates."
          />
        </Modal.Body>
      </Modal>

      <QuickFinder show={finderOpen} onClose={() => setFinderOpen(false)} />
    </>
  );
}
