import { Spinner } from "react-bootstrap";
import { Navigate } from "react-router-dom";
import { useAuth } from "./useAuth.js";

export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Checking session...</span>
        </Spinner>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (role === "admin" && user.role !== "admin") return <Navigate to="/dept" replace />;
  if (role === "dept" && user.role !== "dept" && user.role !== "admin") {
    return <Navigate to="/login" replace />;
  }
  return children;
}
