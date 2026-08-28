import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

function ManageApplications() {
  const { jobId } = useParams();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(null);

  // Interview scheduling state
  const [interviewApplication, setInterviewApplication] = useState(null);
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");

  const token = localStorage.getItem("access_token");

  useEffect(() => {
    const loadApplications = async () => {
      if (!token) {
        setError("Please log in as a recruiter.");
        setLoading(false);
        return;
      }

      try {
        const headers = {
          Authorization: `Bearer ${token}`,
        };

        // Load job details
        const jobResponse = await fetch(`${API_URL}/jobs/${jobId}`);

        if (!jobResponse.ok) {
          throw new Error("Unable to load job");
        }

        const jobData = await jobResponse.json();
        setJob(jobData);

        // Load applications
        const applicationsResponse = await fetch(
          `${API_URL}/applications/job/${jobId}`,
          {
            headers,
          }
        );

        const applicationsData = await applicationsResponse.json();

        if (!applicationsResponse.ok) {
          throw new Error(
            applicationsData.detail || "Unable to load applications"
          );
        }

        setApplications(applicationsData);
      } catch (err) {
        console.error(err);
        setError(err.message || "Unable to load applications");
      } finally {
        setLoading(false);
      }
    };

    loadApplications();
  }, [jobId, token]);



// Close interview scheduler when Escape is pressed
useEffect(() => {
  const handleEscape = (event) => {
    if (event.key === "Escape" && interviewApplication) {
      closeInterviewScheduler();
    }
  };

  document.addEventListener("keydown", handleEscape);

  return () => {
    document.removeEventListener("keydown", handleEscape);
  };
}, [interviewApplication]);

  /*
   * Normal status change.
   * Interview is handled separately because it requires
   * selecting a date and time.
   */
  const updateStatus = async (
    applicationId,
    newStatus,
    selectedInterviewTime = null
  ) => {
    if (!token) {
      setError("Please log in again.");
      return;
    }

    setUpdating(applicationId);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/applications/${applicationId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: newStatus,
            interview_time: selectedInterviewTime,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update application");
      }

      setApplications((currentApplications) =>
        currentApplications.map((application) =>
          application.id === applicationId ? data : application
        )
      );
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to update application");
    } finally {
      setUpdating(null);
    }
  };

  /*
   * Open interview scheduler.
   */
  const openInterviewScheduler = (application) => {
    setInterviewApplication(application);

    // If an interview already exists, pre-fill it.
    if (application.interview_time) {
      const date = new Date(application.interview_time);

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");

      setInterviewDate(`${year}-${month}-${day}`);
      setInterviewTime(`${hours}:${minutes}`);
    } else {
      setInterviewDate("");
      setInterviewTime("");
    }

    setError("");
  };

  /*
   * Close scheduler.
   */
  const closeInterviewScheduler = () => {
    if (updating) return;

    setInterviewApplication(null);
    setInterviewDate("");
    setInterviewTime("");
  };

  /*
   * Confirm interview.
   */
  const confirmInterview = async () => {
    if (!interviewDate || !interviewTime) {
      setError("Please select both an interview date and time.");
      return;
    }

    if (!interviewApplication) {
      return;
    }

    /*
     * Convert local date/time into the format expected by FastAPI.
     */
    const selectedDateTime = new Date(
      `${interviewDate}T${interviewTime}`
    );

    if (Number.isNaN(selectedDateTime.getTime())) {
      setError("Invalid interview date or time.");
      return;
    }

    await updateStatus(
      interviewApplication.id,
      "interview",
      selectedDateTime.toISOString()
    );

    setInterviewApplication(null);
    setInterviewDate("");
    setInterviewTime("");
  };

  const handleStatusChange = (application, newStatus) => {
    if (newStatus === "interview") {
      openInterviewScheduler(application);
      return;
    }

    updateStatus(application.id, newStatus, null);
  };

  if (loading) {
    return (
      <div className="page-message">
        <h2>Loading applications...</h2>
        <p>Getting candidate applications.</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-navbar">
        <Link to="/recruiter/dashboard" className="dashboard-logo">
          JobBoard
        </Link>

        <div className="dashboard-nav">
          <Link to="/recruiter/dashboard">
            Recruiter Dashboard
          </Link>

          <Link to="/">
            Browse Jobs
          </Link>
        </div>
      </header>

      <main className="dashboard-container">
        <Link to="/recruiter/dashboard" className="back-link">
          ← Back to dashboard
        </Link>

        <div className="dashboard-heading">
          <div>
            <p className="eyebrow">APPLICATIONS</p>

            <h1>
              {job?.title || "Job Applications"}
            </h1>

            <p>
              {job?.company || "Company"}
              {job?.location ? ` • ${job.location}` : ""}
            </p>
          </div>
        </div>

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <div className="dashboard-stats">
          <div className="stat-card">
            <span>Total Applications</span>
            <strong>{applications.length}</strong>
          </div>

          <div className="stat-card">
            <span>Applied</span>
            <strong>
              {
                applications.filter(
                  (application) =>
                    application.status === "applied"
                ).length
              }
            </strong>
          </div>

          <div className="stat-card">
            <span>Shortlisted</span>
            <strong>
              {
                applications.filter(
                  (application) =>
                    application.status === "shortlisted"
                ).length
              }
            </strong>
          </div>

          <div className="stat-card">
            <span>Interviews</span>
            <strong>
              {
                applications.filter(
                  (application) =>
                    application.status === "interview"
                ).length
              }
            </strong>
          </div>
        </div>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="eyebrow">CANDIDATES</p>
              <h2>Applications</h2>
            </div>
          </div>

          {applications.length === 0 ? (
            <div className="dashboard-empty">
              <h3>No applications yet</h3>

              <p>
                Candidates who apply for this job will appear here.
              </p>
            </div>
          ) : (
            <div className="application-list">
              {applications.map((application) => (
                <div
                  className="application-card"
                  key={application.id}
                >
                  <div>
                    <p className="application-company">
                      Application #{application.id}
                    </p>

                    <h3>
                      {application.applicant_name ||
                        `Applicant #${application.applicant_id}`}
                    </h3>

                    <p className="application-location">
                      ✉️{" "}
                      {application.applicant_email ||
                        "Email unavailable"}
                    </p>

                    <p className="application-location">
                      Applied{" "}
                      {application.created_at
                        ? new Date(
                            application.created_at
                          ).toLocaleDateString()
                        : ""}
                    </p>

                    {application.interview_time && (
                      <p className="application-location">
                        📅 Interview:{" "}
                        {new Date(
                          application.interview_time
                        ).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="application-right">
                    <span
                      className={`status ${application.status}`}
                    >
                      {application.status}
                    </span>

                    <select
                      value={application.status}
                      disabled={updating === application.id}
                      onChange={(e) =>
                        handleStatusChange(
                          application,
                          e.target.value
                        )
                      }
                    >
                      <option value="applied">
                        Applied
                      </option>

                      <option value="shortlisted">
                        Shortlisted
                      </option>

                      <option value="interview">
                        Interview
                      </option>

                      <option value="rejected">
                        Rejected
                      </option>

                      <option value="hired">
                        Hired
                      </option>
                    </select>

                    {updating === application.id && (
                      <small>Updating...</small>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* INTERVIEW SCHEDULER MODAL */}
      {interviewApplication && (
        <div
          className="interview-modal-overlay"
          onClick={closeInterviewScheduler}
        >
          <div
            className="interview-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="interview-modal-header">
              <div>
                <p className="eyebrow">
                  SCHEDULE INTERVIEW
                </p>

                <h2>Choose interview time</h2>

                <p>
                  Select a date and time for the candidate.
                </p>
              </div>

              <button
                className="interview-close"
                onClick={closeInterviewScheduler}
              >
                ×
              </button>
            </div>

            <div className="interview-candidate">
              <strong>
                {interviewApplication.applicant_name ||
                  `Applicant #${interviewApplication.applicant_id}`}
              </strong>

              <span>
                {interviewApplication.applicant_email ||
                  "Email unavailable"}
              </span>
            </div>

            <div className="interview-form">
              <div className="interview-field">
                <label htmlFor="interview-date">
                  Interview date
                </label>

                <input
                  id="interview-date"
                  type="date"
                  value={interviewDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) =>
                    setInterviewDate(e.target.value)
                  }
                />
              </div>

              <div className="interview-field">
                <label htmlFor="interview-time">
                  Interview time
                </label>

                <input
                  id="interview-time"
                  type="time"
                  value={interviewTime}
                  onChange={(e) =>
                    setInterviewTime(e.target.value)
                  }
                />
              </div>
            </div>

            <div className="interview-preview">
              <span>Selected time</span>

              <strong>
                {interviewDate && interviewTime
                  ? new Date(
                      `${interviewDate}T${interviewTime}`
                    ).toLocaleString()
                  : "Choose a date and time"}
              </strong>
            </div>

            <div className="interview-actions">
              <button
                className="interview-cancel"
                onClick={closeInterviewScheduler}
              >
                Cancel
              </button>

              <button
                className="dashboard-primary-button"
                onClick={confirmInterview}
                disabled={
                  !interviewDate ||
                  !interviewTime ||
                  updating === interviewApplication.id
                }
              >
                {updating === interviewApplication.id
                  ? "Scheduling..."
                  : "Schedule Interview"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageApplications;
