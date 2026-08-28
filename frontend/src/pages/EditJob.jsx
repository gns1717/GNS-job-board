import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

function EditJob() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    company: "",
    description: "",
    location: "",
    link: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("access_token");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const loadJob = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/jobs/${jobId}`);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load job");
        }

        setForm({
          title: data.title || "",
          company: data.company || "",
          description: data.description || "",
          location: data.location || "",
          link: data.link || "",
        });
      } catch (err) {
        console.error(err);
        setError(err.message || "Unable to load job");
      } finally {
        setLoading(false);
      }
    };

    loadJob();
  }, [jobId, navigate, token]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!token) {
      navigate("/login");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/jobs/${jobId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: form.title.trim(),
          company: form.company.trim(),
          description: form.description.trim() || null,
          location: form.location.trim() || null,
          link: form.link.trim() || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update job");
      }

      navigate("/recruiter/dashboard");
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to update job");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-message">
        <h2>Loading job...</h2>
        <p>Getting the job details.</p>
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
            <p className="eyebrow">RECRUITER</p>

            <h1>Edit Job</h1>

            <p>
              Update the details of your job posting.
            </p>
          </div>
        </div>

        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <section className="dashboard-section">
          <form onSubmit={handleSubmit} className="job-form">
            <div className="form-group">
              <label htmlFor="title">
                Job Title
              </label>

              <input
                id="title"
                name="title"
                type="text"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Frontend Developer"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="company">
                Company
              </label>

              <input
                id="company"
                name="company"
                type="text"
                value={form.company}
                onChange={handleChange}
                placeholder="Company name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="location">
                Location
              </label>

              <input
                id="location"
                name="location"
                type="text"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Bengaluru, India"
              />
            </div>

            <div className="form-group">
              <label htmlFor="link">
                Application Link
              </label>

              <input
                id="link"
                name="link"
                type="url"
                value={form.link}
                onChange={handleChange}
                placeholder="https://example.com/apply"
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">
                Job Description
              </label>

              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the role, responsibilities, and requirements..."
                rows="8"
              />
            </div>

            <div className="form-actions">
              <Link
                to="/recruiter/dashboard"
                className="interview-cancel"
              >
                Cancel
              </Link>

              <button
                type="submit"
                className="dashboard-primary-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

export default EditJob;
