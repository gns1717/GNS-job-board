import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navigation from "./components/Navigation";

const API_URL = import.meta.env.VITE_API_URL;

function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [applying, setApplying] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [applicationSuccess, setApplicationSuccess] = useState(false);

  // ---------------------------------------
  // LOGIN STATE
  // ---------------------------------------
  const [loggedIn, setLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setLoggedIn(false);
      setUserRole(null);
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));

      // Make sure token has not expired
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user_email");
        localStorage.removeItem("user_role");

        setLoggedIn(false);
        setUserRole(null);
        return;
      }

      setLoggedIn(true);

      const savedRole = localStorage.getItem("user_role");
      setUserRole(savedRole || null);
    } catch (err) {
      console.error("Unable to read login token:", err);

      localStorage.removeItem("access_token");
      localStorage.removeItem("user_email");
      localStorage.removeItem("user_role");

      setLoggedIn(false);
      setUserRole(null);
    }
  }, []);

  // ---------------------------------------
  // LOAD JOB
  // ---------------------------------------
  useEffect(() => {
    fetch(`${API_URL}/jobs/${id}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Job not found");
        }

        return response.json();
      })
      .then((data) => {
        setJob(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError("Unable to load this job.");
        setLoading(false);
      });
  }, [id]);

  // ---------------------------------------
  // APPLY
  // ---------------------------------------
  const handleApply = async () => {
    const token = localStorage.getItem("access_token");

    // User is not logged in
    if (!token) {
      navigate("/login");
      return;
    }

    // Only applicants can apply
    if (userRole !== "applicant") {
      setApplyMessage("Only applicants can apply for jobs.");
      return;
    }

    setApplying(true);
    setApplyMessage("");
    setApplicationSuccess(false);

    try {
      const response = await fetch(`${API_URL}/applications/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          job_id: job.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to submit application.");
      }

      setApplicationSuccess(true);
      setApplyMessage("Application submitted successfully!");
    } catch (err) {
      console.error(err);
      setApplyMessage(err.message);
    } finally {
      setApplying(false);
    }
  };

  // ---------------------------------------
  // LOGOUT
  // ---------------------------------------
  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_role");

    setLoggedIn(false);
    setUserRole(null);

    navigate("/");
  };

  // ---------------------------------------
  // LOADING
  // ---------------------------------------
  if (loading) {
    return (
      <div className="page-message">
        <h2>Loading job...</h2>
      </div>
    );
  }

  // ---------------------------------------
  // ERROR
  // ---------------------------------------
  if (error || !job) {
    return (
      <div className="page-message">
        <h2>Job not found</h2>

        <Link to="/">
          ← Back to jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="job-details-page">

      {/* ---------------------------------------
          NAVBAR
      --------------------------------------- */}
      <Navigation />

      {/* ---------------------------------------
          JOB DETAILS
      --------------------------------------- */}
      <main className="job-details">
<button
  type="button"
  className="back-link"
  onClick={() => navigate(-1)}
>
  ← Back to jobs
</button>

        <div className="job-details-card">

          <div className="company-logo large">
            {job.company?.charAt(0)?.toUpperCase() || "J"}
          </div>

          <p className="eyebrow">
            JOB OPPORTUNITY
          </p>

          <h1>
            {job.title}
          </h1>

          <p className="details-company">
            {job.company}
          </p>

          <div className="details-meta">
            <span>
              📍 {job.location}
            </span>

            <span>
              💼 Full-time
            </span>
          </div>

          <hr />

          <h2>
            About the role
          </h2>

          <p className="description">
            {job.description}
          </p>

          {/* ---------------------------------------
              APPLY SECTION
          --------------------------------------- */}
          <div className="apply-section">

            <button
              className="apply-button"
              onClick={handleApply}
              disabled={
                applying ||
                applicationSuccess ||
                (loggedIn && userRole === "recruiter")
              }
            >
              {applying
                ? "Applying..."
                : applicationSuccess
                ? "Applied ✓"
                : !loggedIn
                ? "Apply Now"
                : userRole === "recruiter"
                ? "Recruiters Cannot Apply"
                : "Apply Now"}
            </button>

            {applyMessage && (
              <p
                className={
                  applicationSuccess
                    ? "apply-message success"
                    : "apply-message"
                }
              >
                {applyMessage}
              </p>
            )}

          </div>

        </div>

      </main>

    </div>
  );
}

export default JobDetails;
