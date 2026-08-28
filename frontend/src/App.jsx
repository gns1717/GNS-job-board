import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navigation from "./components/Navigation";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applicationSuccess, setApplicationSuccess] = useState(false);
  const [companyFilter, setCompanyFilter] = useState("");

  const [loggedIn, setLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState(null);

  // ---------------------------------------
  // Check login status
  // ---------------------------------------
  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setLoggedIn(false);
      setUserRole(null);
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));

      setLoggedIn(true);

      const savedRole = localStorage.getItem("user_role");

      setUserRole(savedRole || payload.role || null);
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
  // Scroll to section
  // ---------------------------------------
  useEffect(() => {
    const section = location.state?.scrollTo;

    if (!section) {
      return;
    }

    const scrollToSection = () => {
      const element = document.getElementById(section);

      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    };

    const timer = setTimeout(scrollToSection, 100);

    return () => clearTimeout(timer);
  }, [location.state]);

  // ---------------------------------------
  // Load jobs
  // ---------------------------------------
  useEffect(() => {
    fetch(`${API_URL}/jobs/`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load jobs");
        }

        return response.json();
      })
      .then((data) => {
        setJobs(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError("Unable to load jobs. Please try again.");
        setLoading(false);
      });
  }, []);

  // ---------------------------------------
  // Search
  // ---------------------------------------
  const filteredJobs = jobs.filter((job) => {
    const searchText = search.trim().toLowerCase();
    const jobCompany = job.company?.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      job.title?.toLowerCase().includes(searchText) ||
      jobCompany?.includes(searchText) ||
      job.location?.toLowerCase().includes(searchText);

    const matchesCompany =
      !companyFilter ||
      jobCompany === companyFilter.trim().toLowerCase();

    return matchesSearch && matchesCompany;
  });

  // ---------------------------------------
  // Build company list
  // ---------------------------------------
  const companies = Object.values(
    jobs.reduce((companyMap, job) => {
      const companyName = job.company?.trim();

      if (!companyName) {
        return companyMap;
      }

      if (!companyMap[companyName]) {
        companyMap[companyName] = {
          name: companyName,
          jobs: [],
        };
      }

      companyMap[companyName].jobs.push(job);

      return companyMap;
    }, {})
  );

  // ---------------------------------------
  // Logout
  // ---------------------------------------
  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_role");

    setLoggedIn(false);
    setUserRole(null);

    navigate("/");
  };

  return (
    <div className="app">
      {/* ---------------------------------------
          NAVBAR
      --------------------------------------- */}
      <Navigation />

      {/* ---------------------------------------
          MAIN
      --------------------------------------- */}
      <main>
        {/* ---------------------------------------
            HERO
        --------------------------------------- */}
        <section className="hero">
          <div className="hero-content">
            <p className="eyebrow">
              FIND YOUR NEXT OPPORTUNITY
            </p>

            <h1>
              Find a job you
              <br />
              <span>actually want.</span>
            </h1>

            <p className="hero-text">
              Discover opportunities from growing companies and take the next
              step in your career.
            </p>

            <div className="search-box">
              <input
                type="text"
                placeholder="Search jobs, companies or locations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <button>Search Jobs</button>
            </div>
          </div>
        </section>

        {/* ---------------------------------------
            JOBS
        --------------------------------------- */}
        <section className="jobs-section" id="jobs">
          <div className="section-header">
            <div>
              <p className="eyebrow">
                OPPORTUNITIES
              </p>

              <h2>
                Latest jobs
              </h2>
            </div>

            {companyFilter && (
              <button
                className="clear-filter"
                onClick={() => setCompanyFilter("")}
              >
                Showing jobs at {companyFilter} ×
              </button>
            )}

            <span className="job-count">
              {loading
                ? "Loading..."
                : `${filteredJobs.length} jobs found`}
            </span>
          </div>

          {loading && (
            <div className="no-results">
              <h3>
                Loading jobs...
              </h3>

              <p>
                Getting the latest opportunities.
              </p>
            </div>
          )}

          {error && (
            <div className="no-results">
              <h3>
                Something went wrong
              </h3>

              <p>
                {error}
              </p>
            </div>
          )}

          {!loading && !error && (
            <div className="jobs-grid">
              {filteredJobs.map((job) => (
                <article
                  className="job-card"
                  key={job.id}
                >
                  <div className="company-logo">
                    {job.company?.charAt(0)?.toUpperCase() || "J"}
                  </div>

                  <div className="job-info">
                    <h3>
                      {job.title}
                    </h3>

                    <p className="company">
                      {job.company}
                    </p>

                    <div className="job-meta">
                      <span>
                        📍 {job.location}
                      </span>

                      <span>
                        💼 Full-time
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/jobs/${job.id}`}
                    className="view-job"
                  >
                    View Job →
                  </Link>
                </article>
              ))}

              {filteredJobs.length === 0 && (
                <div className="no-results">
                  <h3>
                    No jobs found
                  </h3>

                  <p>
                    Try searching for another job, company, or location.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ---------------------------------------
            COMPANIES
        --------------------------------------- */}
        <section
          id="companies"
          className="companies-section"
        >
          <div className="section-header">
            <div>
              <p className="eyebrow">
                COMPANIES
              </p>

              <h2>
                Discover companies
              </h2>

              <p>
                Explore companies that are currently hiring on GNS Connect.
              </p>
            </div>

            <span className="job-count">
              {companies.length}{" "}
              {companies.length === 1
                ? "company"
                : "companies"}
            </span>
          </div>

          {companies.length === 0 ? (
            <div className="dashboard-empty">
              <h3>
                No companies yet
              </h3>

              <p>
                Companies will appear here when recruiters post jobs.
              </p>
            </div>
          ) : (
            <div className="companies-grid">
              {companies.map((company) => {
                const locations = [
                  ...new Set(
                    company.jobs
                      .map((job) => job.location)
                      .filter(Boolean)
                  ),
                ];

                return (
                  <article
                    className="company-card"
                    key={company.name}
                  >
                    <div className="company-logo large">
                      {company.name
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="company-card-content">
                      <h3>
                        {company.name}
                      </h3>

                      <p className="company-job-count">
                        {company.jobs.length}{" "}
                        {company.jobs.length === 1
                          ? "open position"
                          : "open positions"}
                      </p>

                      {locations.length > 0 && (
                        <p className="company-locations">
                          📍 {locations.join(" • ")}
                        </p>
                      )}

                      <div className="company-card-jobs">
                        {company.jobs
                          .slice(0, 3)
                          .map((job) => (
                            <Link
                              key={job.id}
                              to={`/jobs/${job.id}`}
                            >
                              {job.title}
                            </Link>
                          ))}
                      </div>

                      <button
                        className="view-company-jobs"
                        onClick={() => {
                          setSearch("");
                          setCompanyFilter(company.name);

                          setTimeout(() => {
                            document
                              .getElementById("jobs")
                              ?.scrollIntoView({
                                behavior: "smooth",
                              });
                          }, 0);
                        }}
                      >
                        View Jobs →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ---------------------------------------
            ABOUT
        --------------------------------------- */}
        <section
          id="about"
          className="about-section"
        >
          <div className="about-content">
            <div className="about-heading">
              <p className="eyebrow">
                ABOUT GNS CONNECT
              </p>

              <h2>
                A simpler way to find
                <br />
                work that matters.
              </h2>
            </div>

            <div className="about-text">
              <p>
                GNS Connect brings job seekers and recruiters together
                in one simple platform. Applicants can discover
                opportunities, apply for jobs, and keep track of their
                application progress.
              </p>

              <p>
                Recruiters can create and manage job postings, review
                candidates, update application statuses, and schedule
                interviews.
              </p>
            </div>
          </div>

          <div className="about-features">
            <div className="about-feature">
              <span className="about-feature-icon">
                🔎
              </span>

              <h3>
                Find opportunities
              </h3>

              <p>
                Search jobs by title, company, or location and discover
                roles that match your interests.
              </p>
            </div>

            <div className="about-feature">
              <span className="about-feature-icon">
                📋
              </span>

              <h3>
                Track applications
              </h3>

              <p>
                Keep your applications organized and see when your
                application moves from applied to shortlisted,
                interview, or hired.
              </p>
            </div>

            <div className="about-feature">
              <span className="about-feature-icon">
                💼
              </span>

              <h3>
                Hire with confidence
              </h3>

              <p>
                Recruiters can manage their postings, review applicants,
                and keep the hiring process organized from one dashboard.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* ---------------------------------------
          FOOTER
      --------------------------------------- */}
      <footer>
        <div className="logo">
          GNS Connect
        </div>

        <p>
          © 2026 GNS Connect. Find work that matters.
        </p>
      </footer>
    </div>
  );
}

export default App;
