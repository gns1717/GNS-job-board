# Job Board & Application Tracker API

A FastAPI backend to track job postings and your own applications, with
Google Calendar integration for interview scheduling.

## Features
- JWT auth with two roles: `recruiter` and `applicant`
- Recruiters: post/edit/delete jobs, view applicants, update application status
- Applicants: browse/search jobs, apply, track your own application statuses
- When a recruiter marks an application as "interview", an event is
  automatically created on Google Calendar

## 1. Setup

```bash
cd jobboard
python3 -m venv venv
source venv/bin/activate        # on Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then edit .env — set a real SECRET_KEY
```

By default `.env` uses SQLite (`jobboard.db`) — zero extra setup, good for
getting started. Switch `DATABASE_URL` to a Postgres URL later if more than
1-2 people will use it at once.

## 2. Run it

```bash
uvicorn app.main:app --reload
```

Open **http://127.0.0.1:8000/docs** — this is FastAPI's built-in interactive
Swagger UI. You can test every endpoint from there without writing any
frontend code first.

## 3. Basic flow to try in /docs

1. `POST /auth/signup` — create a recruiter account (`role: recruiter`)
2. `POST /auth/signup` — create an applicant account (`role: applicant`)
3. `POST /auth/login` — log in as either, copy the `access_token`
4. Click the "Authorize" button (top right of /docs), paste the token
5. As recruiter: `POST /jobs/` to post a job
6. As applicant: `GET /jobs/` to see it, `POST /applications/` to apply
7. As recruiter: `PATCH /applications/{id}/status` → set status to
   `interview` and give an `interview_time` — this triggers the calendar event

## 4. Google Calendar setup (optional but you asked for it)

This lets the app create a real calendar event whenever an application status
is set to "interview".

1. Go to https://console.cloud.google.com/ and create a project
2. Enable the **Google Calendar API** for that project
3. Go to APIs & Services → Credentials → Create Credentials → OAuth client ID
   - Application type: **Desktop app**
4. Download the JSON, rename it `credentials.json`, place it in the project
   root (same folder as `requirements.txt`)
5. Run once:
   ```bash
   python generate_token.py
   ```
   A browser window opens — log in with the Google account you want events
   created on, approve access. This creates `token.json`.
6. That's it. From now on, every "interview" status update creates a real
   Google Calendar event automatically. No calendar setup? The app still
   works fine — it just skips the calendar step silently.

**Note:** this creates events on ONE Google account (whoever ran
`generate_token.py`) — it is not a separate OAuth login per user. That's the
right scope for a personal/few-friends project; a per-user OAuth flow is a
much bigger feature and not needed here.

## 5. Deploying (so you can use it from your phone too)

- Push this repo to GitHub
- Deploy on [Render](https://render.com) or [Railway](https://railway.app)
  (both have free tiers) — point it at a Postgres addon instead of SQLite
  once deployed, since SQLite doesn't persist well on most free hosting
- Set your `.env` variables in their dashboard, not in the repo

## What's intentionally NOT included (future work, not scope creep)
- Frontend UI (build a minimal one separately once this is stable)
- Real-time notifications / WebSockets
- Pulling live job postings from LinkedIn/Indeed (needs scraping or API
  access — separate project)
- Resume upload/parsing, email notifications

## Project structure
```
jobboard/
├── app/
│   ├── main.py            # app entrypoint, mounts routers
│   ├── database.py        # DB engine/session
│   ├── models.py          # SQLAlchemy models
│   ├── schemas.py         # Pydantic request/response schemas
│   ├── auth_utils.py      # JWT + password hashing + role checks
│   ├── google_calendar.py # Calendar integration
│   └── routers/
│       ├── auth.py
│       ├── jobs.py
│       └── applications.py
├── generate_token.py      # one-time Google OAuth setup script
├── requirements.txt
└── .env.example
```
