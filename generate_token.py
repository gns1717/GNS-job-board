"""
Run this ONCE from the project root: python generate_token.py
It will open a browser, ask you to log into Google, and save token.json.
Make sure credentials.json (downloaded from Google Cloud Console) is in this
same folder first.
"""
from app.google_calendar import _get_credentials

if __name__ == "__main__":
    creds = _get_credentials()
    if creds:
        print("Success! token.json created. Calendar integration is ready.")
    else:
        print("credentials.json not found. Place it in this folder and re-run.")
