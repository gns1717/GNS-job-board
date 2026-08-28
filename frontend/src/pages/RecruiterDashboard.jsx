import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

function RecruiterDashboard() {
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("access_token");

  // ---------------------------------------------------------
  // LOAD RECRUITER DASHBOARD
  // ---------------------------------------------------------
  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        // ---------------------------------------------------
        // Get ONLY this recruiter's jobs
        // ---------------------------------------------------
        const jobsResponse = await fetch(
          `${API_URL}/jobs/mine`,
          {
            headers,
          }
        );

        const jobsData = await jobsResponse.json();

        if (!jobsResponse.ok) {
          throw new Error(
            jobsData.detail || "Unable to load your jobs"
          );
        }

        setJobs(jobsData);

        // ---------------------------------------------------
        // Get applications for each of the recruiter's jobs
        // ---------------------------------------------------
        const applicationResults = await Promise.all(
          jobsData.map(async (job) => {
            try {
              const response = await fetch(
                `${API_URL}/applications/job/${job.id}`,
                {
                  headers,
                }
              );

              if (!response.ok) {
                return [];
              }

              return await response.json();
            } catch (err) {
              console.error(
                `Unable to load applications for job ${job.id}:`,
                err
              );

              return [];
            }
          })
        );

        setApplications(applicationResults.flat());
      } catch (err) {
        console.error(err);

        setError(
          err.message || "Unable to load recruiter dashboard"
        );
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate, token]);

  // ---------------------------------------------------------
  // LOGOUT
  // ---------------------------------------------------------
  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_role");

    navigate("/login");
  };

  // ---------------------------------------------------------
  // DASHBOARD STATISTICS
  // ---------------------------------------------------------
  const pendingApplications = applications.filter(
    (application) =>
      application.status === "applied"
  ).length;

  const interviews = applications.filter(
    (application) =>
      application.status === "interview"
  ).length;

  // ---------------------------------------------------------
  // LOADING
  // ---------------------------------------------------------
  if (loading) {
    return (
      <div className="page-message">
        <h2>Loading dashboard...</h2>

        <p>
          Getting your jobs and applications.
        </p>
      </div>
    );
  }

  // ---------------------------------------------------------
  // DASHBOARD
  // ---------------------------------------------------------
  return (
    <div className="dashboard-page">

      {/* ---------------------------------------------------
          NAVBAR
      --------------------------------------------------- */}
      <header className="dashboard-navbar">

        <Link
          to="/"
          className="dashboard-logo"
        >
          JobBoard
        </Link>

        <div className="dashboard-nav">

          <Link to="/">
            Browse Jobs
          </Link>

          <button onClick={logout}>
            Logout
          </button>

        </div>
      </header>


      {/* ---------------------------------------------------
          MAIN
      --------------------------------------------------- */}
      <main className="dashboard-container">

        {/* HEADER */}
        <div className="dashboard-heading">

          <div>

            <p className="eyebrow">
              RECRUITER
            </p>

            <h1>
              Recruiter Dashboard
            </h1>

            <p>
              Manage your job postings and review
              applications from candidates.
            </p>

          </div>

          <Link
            to="/recruiter/jobs/new"
            className="dashboard-primary-button"
          >
            + Post a Job
          </Link>

        </div>


        {/* ERROR */}
        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}


        {/* -------------------------------------------------
            STATISTICS
        ------------------------------------------------- */}
        <div className="dashboard-stats">

          <div className="stat-card">
            <span>
              Jobs Posted
            </span>

            <strong>
              {jobs.length}
            </strong>
          </div>


          <div className="stat-card">
            <span>
              Total Applications
            </span>

            <strong>
              {applications.length}
            </strong>
          </div>


          <div className="stat-card">
            <span>
              Pending
            </span>

            <strong>
              {pendingApplications}
            </strong>
          </div>


          <div className="stat-card">
            <span>
              Interviews
            </span>

            <strong>
              {interviews}
            </strong>
          </div>

        </div>


        {/* -------------------------------------------------
            MY JOBS
        ------------------------------------------------- */}
        <section className="dashboard-section">

          <div className="dashboard-section-heading">

            <div>

              <p className="eyebrow">
                YOUR POSTINGS
              </p>

              <h2>
                My Jobs
              </h2>

            </div>

          </div>


          {/* NO JOBS */}
          {jobs.length === 0 ? (

            <div className="dashboard-empty">

              <h3>
                No jobs posted yet
              </h3>

              <p>
                Create your first job posting to start
                receiving applications.
              </p>

              <Link
                to="/recruiter/jobs/new"
                className="dashboard-primary-button"
              >
                Post Your First Job
              </Link>

            </div>

          ) : (

            <div className="application-list">

              {jobs.map((job) => {

                const jobApplications =
                  applications.filter(
                    (application) =>
                      application.job_id === job.id
                  );

                return (

                  <div
                    className="application-card"
                    key={job.id}
                  >

                    {/* JOB INFORMATION */}
                    <div>

                      <p className="application-company">
                        {job.company}
                      </p>

                      <h3>
                        {job.title}
                      </h3>

                      <p className="application-location">
                        📍{" "}
                        {job.location ||
                          "Location not specified"}
                      </p>

                      <p>
                        {jobApplications.length}{" "}
                        {jobApplications.length === 1
                          ? "application"
                          : "applications"}
                      </p>

                    </div>


                    {/* ACTIONS */}
                    <div className="application-right">

  <Link
    to={`/jobs/${job.id}`}
  >
    View Job
  </Link>

  <Link
    to={`/recruiter/jobs/${job.id}/edit`}
  >
    Edit Job
  </Link>

  <Link
    to={`/recruiter/jobs/${job.id}/applications`}
  >
    Manage Applications
  </Link>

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

export default RecruiterDashboard;
