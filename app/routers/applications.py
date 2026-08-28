from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth_utils, google_calendar
from ..database import get_db

router = APIRouter(prefix="/applications", tags=["applications"])


def application_response(application: models.Application):
    return {
        "id": application.id,
        "job_id": application.job_id,
        "applicant_id": application.applicant_id,
        "status": application.status,
        "interview_time": application.interview_time,
        "created_at": application.created_at,
        "applicant_name": application.applicant.name if application.applicant else None,
        "applicant_email": application.applicant.email if application.applicant else None,
    }


@router.post("/", response_model=schemas.ApplicationOut, status_code=201)
def apply_to_job(
    app_in: schemas.ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.require_role(models.RoleEnum.applicant)),
):
    job = db.query(models.Job).filter(models.Job.id == app_in.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    existing = db.query(models.Application).filter(
        models.Application.job_id == app_in.job_id,
        models.Application.applicant_id == current_user.id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already applied to this job")

    application = models.Application(job_id=app_in.job_id, applicant_id=current_user.id)
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.get("/me", response_model=List[schemas.ApplicationOut])
def my_applications(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        auth_utils.require_role(models.RoleEnum.applicant)
    ),
):
    applications = (
        db.query(models.Application)
        .filter(models.Application.applicant_id == current_user.id)
        .order_by(models.Application.created_at.desc())
        .all()
    )

    return [application_response(application) for application in applications]


@router.get("/job/{job_id}", response_model=List[schemas.ApplicationOut])
def applicants_for_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        auth_utils.require_role(models.RoleEnum.recruiter)
    ),
):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()

    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    if job.recruiter_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only view applicants for your own jobs",
        )

    applications = (
        db.query(models.Application)
        .filter(models.Application.job_id == job_id)
        .order_by(models.Application.created_at.desc())
        .all()
    )

    return [application_response(application) for application in applications]


@router.patch("/{application_id}/status", response_model=schemas.ApplicationOut)
def update_status(
    application_id: int,
    status_in: schemas.ApplicationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.require_role(models.RoleEnum.recruiter)),
):
    application = db.query(models.Application).filter(models.Application.id == application_id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    job = db.query(models.Job).filter(models.Job.id == application.job_id).first()
    if job.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update applications for your own jobs")

    # If moving to "interview" status, create a Google Calendar event
    if status_in.status == models.StatusEnum.interview:
        if not status_in.interview_time:
            raise HTTPException(status_code=400, detail="interview_time is required when setting status to 'interview'")

        applicant = db.query(models.User).filter(models.User.id == application.applicant_id).first()
        event_id = google_calendar.create_interview_event(
            job_title=job.title,
            company=job.company,
            start_time=status_in.interview_time,
            attendee_email=applicant.email,
        )
        application.calendar_event_id = event_id  # None if calendar isn't configured — app still works
        application.interview_time = status_in.interview_time

    application.status = status_in.status
    db.commit()
    db.refresh(application)
    return application
