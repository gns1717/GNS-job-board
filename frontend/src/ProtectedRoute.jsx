import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, role }) {
  const token = localStorage.getItem("access_token");
  const userRole = localStorage.getItem("user_role");

  // Not logged in
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Logged in, but wrong role
  if (role && userRole !== role) {
    if (userRole === "recruiter") {
      return <Navigate to="/recruiter/dashboard" replace />;
    }

    if (userRole === "applicant") {
      return <Navigate to="/applicant/dashboard" replace />;
    }

    // No valid role stored
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
