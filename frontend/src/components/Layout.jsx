import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Button, Container, Nav, Navbar } from "react-bootstrap";
import { useAuth } from "../auth/useAuth.js";
import QuickFinder from "./QuickFinder.jsx";
import logo from "../assets/dilla-logo.jpg";

export default function Layout() {
  const { user, signOut } = useAuth();
  const [finderOpen, setFinderOpen] = useState(false);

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
      <Navbar expand="lg" className="du-nav">
        <Container>
          <Navbar.Brand as={Link} to="/" className="d-flex align-items-center gap-2">
            <img src={logo} alt="Dilla University logo" height="44" style={{ borderRadius: 6 }} />
            DU SmartInfo
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="main-nav" />
          <Navbar.Collapse id="main-nav">
            <Nav className="me-auto">
              <Nav.Link as={NavLink} to="/" end>Home</Nav.Link>
              <Nav.Link as={NavLink} to="/departments">Departments and offices</Nav.Link>
            </Nav>
            <div className="d-flex align-items-center gap-2">
              <Button variant="outline-primary" size="sm" onClick={() => setFinderOpen(true)}>
                Find (Ctrl+K)
              </Button>
              {user && (
                <>
                  <Nav.Link as={NavLink} to={`/${user.role}`}>My dashboard</Nav.Link>
                  <Button variant="outline-primary" size="sm" onClick={signOut}>Sign out</Button>
                </>
              )}
            </div>
          </Navbar.Collapse>
        </Container>
      </Navbar>
      <main>
        <Container className="py-4">
          <Outlet />
        </Container>
      </main>
      <QuickFinder show={finderOpen} onClose={() => setFinderOpen(false)} />
    </>
  );
}