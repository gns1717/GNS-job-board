import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

function PostJob() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    company: "",
    description: "",
    location: "",
    link: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("access_token");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!token) {
      navigate("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/jobs/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to create job");
      }

      // Job created successfully
      navigate("/recruiter/dashboard");
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to create job");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card post-job-card">
        <Link to="/recruiter/dashboard" className="auth-logo">
          JobBoard
        </Link>

        <h1>Post a new job</h1>

        <p className="auth-subtitle">
          Create a job posting and start receiving applications.
        </p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Job title</label>

          <input
            type="text"
            name="title"
            placeholder="e.g. Python Backend Developer"
            value={form.title}
            onChange={handleChange}
            required
          />

          <label>Company</label>

          <input
            type="text"
            name="company"
            placeholder="e.g. ABC Technologies"
            value={form.company}
            onChange={handleChange}
            required
          />

          <label>Location</label>

          <input
            type="text"
            name="location"
            placeholder="e.g. Bangalore"
            value={form.location}
            onChange={handleChange}
          />

          <label>Job description</label>

          <textarea
            name="description"
            placeholder="Describe the role, responsibilities, requirements..."
            value={form.description}
            onChange={handleChange}
            rows="7"
          />

          <label>Application link</label>

          <input
            type="url"
            name="link"
            placeholder="https://example.com/apply"
            value={form.link}
            onChange={handleChange}
          />

          <button
            className="auth-button"
            type="submit"
            disabled={loading}
          >
            {loading ? "Publishing..." : "Publish Job"}
          </button>
        </form>

        <p className="auth-switch">
          <Link to="/recruiter/dashboard">
            ← Back to recruiter dashboard
          </Link>
        </p>
      </div>
    </div>
  );
}

export default PostJob;
