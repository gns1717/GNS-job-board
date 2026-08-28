"""
Google Calendar integration.

SETUP (one-time, do this before running the app):
1. Go to https://console.cloud.google.com/ -> create a project.
2. Enable the "Google Calendar API" for that project.
3. Go to "APIs & Services" -> "Credentials" -> Create Credentials -> OAuth client ID.
   - Application type: Desktop app
4. Download the JSON file, save it as `credentials.json` in the project root
   (same folder as requirements.txt).
5. Run `python generate_token.py` once (script below). A browser window will
   open asking you to log in to your Google account and grant calendar access.
   This creates `token.json`, which the app will reuse after that — no need
   to log in again unless you delete it.

NOTE: This is a single-account setup (fine for personal / few-friends use).
Every interview event gets created on the calendar of whoever generated
token.json. It is NOT a per-user OAuth flow for every applicant.
"""

import os
from datetime import timedelta
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

SCOPES = ["https://www.googleapis.com/auth/calendar.events"]
TOKEN_PATH = "token.json"
CREDENTIALS_PATH = "credentials.json"


def _get_credentials():
    creds = None
    if os.path.exists(TOKEN_PATH):
        creds = Credentials.from_authorized_user_file(TOKEN_PATH, SCOPES)

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not os.path.exists(CREDENTIALS_PATH):
                return None  # not set up yet — caller should handle gracefully
            flow = InstalledAppFlow.from_client_secrets_file(CREDENTIALS_PATH, SCOPES)
            creds = flow.run_local_server(port=0)

        with open(TOKEN_PATH, "w") as token_file:
            token_file.write(creds.to_json())

    return creds


def create_interview_event(job_title: str, company: str, start_time, attendee_email: str = None) -> str | None:
    """
    Creates a 1-hour calendar event for an interview.
    Returns the created event's id, or None if calendar isn't configured.
    """
    creds = _get_credentials()
    if creds is None:
        return None  # Calendar not set up — app should still work without it

    service = build("calendar", "v3", credentials=creds)

    event_body = {
        "summary": f"Interview: {job_title} @ {company}",
        "description": "Interview scheduled via Job Board tracker.",
        "start": {"dateTime": start_time.isoformat(), "timeZone": "Asia/Kolkata"},
        "end": {"dateTime": (start_time + timedelta(hours=1)).isoformat(), "timeZone": "Asia/Kolkata"},
    }
    if attendee_email:
        event_body["attendees"] = [{"email": attendee_email}]

    created_event = service.events().insert(calendarId="primary", body=event_body).execute()
    return created_event.get("id")


def delete_event(event_id: str) -> None:
    creds = _get_credentials()
    if creds is None or not event_id:
        return
    service = build("calendar", "v3", credentials=creds)
    try:
        service.events().delete(calendarId="primary", eventId=event_id).execute()
    except Exception:
        pass  # event may already be deleted/missing — non-critical
