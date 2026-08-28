from fastapi import FastAPI
from .database import Base, engine
from .routers import auth, jobs, applications
from fastapi.middleware.cors import CORSMiddleware
import os

# Creates tables on startup if they don't exist yet
Base.metadata.create_all(bind=engine)

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

app = FastAPI(
    title="Job Board & Application Tracker API",
    description="Track your job applications, statuses, and interview schedule.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(jobs.router)
app.include_router(applications.router)


@app.get("/")
def root():
    return {
        "message": "Job Board API is running. Visit /docs for the interactive API docs."
    }