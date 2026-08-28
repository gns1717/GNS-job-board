from fastapi import FastAPI
from .database import Base, engine
from .routers import auth, jobs, applications

# Creates tables on startup if they don't exist yet
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Job Board & Application Tracker API",
    description="Track your job applications, statuses, and interview schedule.",
    version="1.0.0",
)

app.include_router(auth.router)
app.include_router(jobs.router)
app.include_router(applications.router)


@app.get("/")
def root():
    return {"message": "Job Board API is running. Visit /docs for the interactive API docs."}
