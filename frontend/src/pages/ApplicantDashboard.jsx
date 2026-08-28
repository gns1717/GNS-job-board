import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

function ApplicantDashboard() {
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      navigate("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const authHeaders = {
        Authorization: `Bearer ${token}`,
      };

      // ---------------------------------------
      // 1. Load applicant's applications
      // ---------------------------------------
      const applicationsResponse = await fetch(
        `${API_URL}/applications/me`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      if (applicationsResponse.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user_email");
        navigate("/login");
        return;
      }

      if (applicationsResponse.status === 403) {
        throw new Error(
          "Your account does not have applicant permissions."
        );
      }

      if (!applicationsResponse.ok) {
        const errorData =
          await applicationsResponse.json().catch(() => ({}));

        throw new Error(
          errorData.detail || "Unable to load applications."
        );
      }

      const applicationsData = await applicationsResponse.json();

      // ---------------------------------------
      // 2. Load available jobs
      // ---------------------------------------
      const jobsResponse = await fetch(`${API_URL}/jobs/`);

      if (!jobsResponse.ok) {
        throw new Error("Unable to load jobs.");
      }

      const jobsData = await jobsResponse.json();

      // ---------------------------------------
      // 3. Store the actual API data
      // ---------------------------------------
      setApplications(applicationsData);
      setJobs(jobsData);
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Find the job belonging to an application
  const getJob = (jobId) => {
    return jobs.find((job) => job.id === jobId);
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_email");
    navigate("/login");
  };

  // Count pending applications
  const pendingApplications = applications.filter(
    (application) => application.status === "applied"
  ).length;

  return (
    <div className="dashboard-page">
      {/* ---------------------------------------
          NAVBAR
      --------------------------------------- */}
      <header className="dashboard-navbar">
        <Link to="/" className="dashboard-logo">
          JobBoard
        </Link>

        <div className="dashboard-nav">
          <Link to="/">Browse Jobs</Link>

          <button onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {/* ---------------------------------------
          MAIN
      --------------------------------------- */}
      <main className="dashboard-container">

        {/* Heading */}
        <div className="dashboard-heading">
          <div>
            <p className="eyebrow">APPLICANT</p>

            <h1>My Dashboard</h1>

            <p>
              Track your job applications and discover new opportunities.
            </p>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        {/* ---------------------------------------
            STATISTICS
        --------------------------------------- */}
        <div className="dashboard-stats">

          <div className="stat-card">
            <span>Applications</span>
            <strong>
              {applications.length}
            </strong>
          </div>

          <div className="stat-card">
            <span>Available Jobs</span>
            <strong>
              {jobs.length}
            </strong>
          </div>

          <div className="stat-card">
            <span>Pending</span>
            <strong>
              {pendingApplications}
            </strong>
          </div>

        </div>

        {/* ---------------------------------------
            APPLICATIONS
        --------------------------------------- */}
        <section className="dashboard-section">

          <div className="dashboard-section-heading">
            <div>
              <p className="eyebrow">
                YOUR ACTIVITY
              </p>

              <h2>
                My Applications
              </h2>
            </div>

            <button
              className="refresh-button"
              onClick={loadDashboard}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {/* Loading */}
          {loading && (
            <div className="dashboard-empty">
              <h3>
                Loading your applications...
              </h3>

              <p>
                Please wait while we get your latest activity.
              </p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="dashboard-empty">
              <h3>
                Unable to load applications
              </h3>

              <p>
                {error}
              </p>

              <button
                className="dashboard-primary-button"
                onClick={loadDashboard}
              >
                Try Again
              </button>
            </div>
          )}

          {/* No applications */}
          {!loading &&
            !error &&
            applications.length === 0 && (
              <div className="dashboard-empty">

                <h3>
                  No applications yet
                </h3>

                <p>
                  Find a job and submit your first application.
                </p>

                <Link
                  to="/"
                  className="dashboard-primary-button"
                >
                  Browse Jobs
                </Link>

              </div>
            )}

          {/* Applications */}
          {!loading &&
            !error &&
            applications.length > 0 && (
              <div className="application-list">

                {applications.map((application) => {
                  const job = getJob(application.job_id);

                  return (
                    <div
                      className="application-card"
                      key={application.id}
                    >

                      {/* Job information */}
                      <div>

                        <p className="application-company">
                          {job?.company || "Company"}
                        </p>

                        <h3>
                          {job?.title ||
                            `Job #${application.job_id}`}
                        </h3>

                        {job?.location && (
                          <p className="application-location">
                            📍 {job.location}
                          </p>
                        )}

                        <p className="application-date">
                          Applied on{" "}
                          {new Date(
                            application.created_at
                          ).toLocaleDateString()}
                        </p>

                        {application.interview_time && (
  <div>
    <p className="application-interview">
      📅 Interview:{" "}
      {new Date(
        application.interview_time
      ).toLocaleString()}
    </p>

    <a
      href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
        `${job?.title || "Job Interview"} - ${job?.company || "Company"}`
      )}&dates=${(() => {
        const start = new Date(application.interview_time);
        const end = new Date(start.getTime() + 60 * 60 * 1000);

        const formatGoogleDate = (date) =>
          date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

        return `${formatGoogleDate(start)}/${formatGoogleDate(end)}`;
      })()}&details=${encodeURIComponent(
        `Interview for ${job?.title || "Job position"} at ${
          job?.company || "Company"
        }.`
      )}&location=${encodeURIComponent(job?.location || "")}`}
      target="_blank"
      rel="noopener noreferrer"
      className="calendar-button"
    >
      📅 Add to Google Calendar
    </a>
  </div>
)}

                      </div>

                      {/* Application status */}
                      <div className="application-right">

                        <span
                          className={`status ${application.status}`}
                        >
                          {application.status}
                        </span>

                        {job && (
                          <Link
                            to={`/jobs/${job.id}`}
                          >
                            View Job
                          </Link>
                        )}

                      </div>

                    </div>
                  );
                })}

              </div>
            )}

        </section>

      </main>
    </div>
  );
}

export default ApplicantDashboard;

