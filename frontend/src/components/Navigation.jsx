import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Navigation() {
  const navigate = useNavigate();

  const [token, setToken] = useState(
    () => localStorage.getItem("access_token")
  );

  const [role, setRole] = useState(
    () => localStorage.getItem("user_role")
  );

  // ---------------------------------------
  // Keep navbar authentication state in sync
  // ---------------------------------------
  useEffect(() => {
    const syncAuthState = () => {
      const currentToken = localStorage.getItem("access_token");
      const currentRole = localStorage.getItem("user_role");

      setToken(currentToken);
      setRole(currentRole);
    };

    // Check when the component mounts.
    syncAuthState();

    // Listen for storage changes from other browser tabs/windows.
    window.addEventListener("storage", syncAuthState);

    return () => {
      window.removeEventListener("storage", syncAuthState);
    };
  }, []);

  // ---------------------------------------
  // Navigate / scroll to a section
  // ---------------------------------------
  const goToSection = (section) => {
    if (window.location.pathname === "/") {
      const element = document.getElementById(section);

      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }

      return;
    }

    navigate("/", {
      state: {
        scrollTo: section,
      },
    });
  };

  // ---------------------------------------
  // Logout
  // ---------------------------------------
  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_role");

    // Immediately update this navbar.
    setToken(null);
    setRole(null);

    navigate("/");
  };

  // ---------------------------------------
  // Dashboard navigation
  // ---------------------------------------
  const goToDashboard = () => {
    if (role === "recruiter") {
      navigate("/recruiter/dashboard");
      return;
    }

    if (role === "applicant") {
      navigate("/applicant/dashboard");
      return;
    }

    // If the token exists but role is missing/invalid,
    // send the user to login instead of guessing.
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_role");

    setToken(null);
    setRole(null);

    navigate("/login");
  };

  return (
    <header className="navbar">
      {/* ---------------------------------------
          LOGO
      --------------------------------------- */}
      <Link to="/" className="logo">
        GNS Connect
      </Link>

      {/* ---------------------------------------
          MAIN NAVIGATION
      --------------------------------------- */}
      <nav>
        <button
          type="button"
          onClick={() => goToSection("jobs")}
        >
          Jobs
        </button>

        <button
          type="button"
          onClick={() => goToSection("companies")}
        >
          Companies
        </button>

        <button
          type="button"
          onClick={() => goToSection("about")}
        >
          About
        </button>
      </nav>

      {/* ---------------------------------------
          AUTH BUTTONS
      --------------------------------------- */}
      <div className="nav-buttons">
        {!token ? (
          <>
            <Link
              to="/login"
              className="login-btn"
            >
              Login
            </Link>

            <Link
              to="/signup"
              className="signup-btn"
            >
              Sign Up
            </Link>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={goToDashboard}
              className="login-btn"
            >
              {role === "recruiter"
                ? "Recruiter Dashboard"
                : "My Dashboard"}
            </button>

            <button
              type="button"
              onClick={logout}
              className="signup-btn"
            >
              Logout
            </button>
          </>
        )}
      </div>
    </header>
  );
}

export default Navigation;
