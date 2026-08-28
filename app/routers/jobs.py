from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth_utils
from ..database import get_db


router = APIRouter(prefix="/jobs", tags=["jobs"])


# ---------------------------------------------------------
# CREATE JOB
# ---------------------------------------------------------
@router.post(
    "/",
    response_model=schemas.JobOut,
    status_code=201,
)
def create_job(
    job_in: schemas.JobCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        auth_utils.require_role(models.RoleEnum.recruiter)
    ),
):
    job = models.Job(
        **job_in.dict(),
        recruiter_id=current_user.id,
    )

    db.add(job)
    db.commit()
    db.refresh(job)

    return job


# ---------------------------------------------------------
# GET ALL PUBLIC JOBS
# ---------------------------------------------------------
@router.get(
    "/",
    response_model=List[schemas.JobOut],
)
def list_jobs(
    search: Optional[str] = None,
    location: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(models.Job)

    if search:
        query = query.filter(
            models.Job.title.ilike(f"%{search}%")
        )

    if location:
        query = query.filter(
            models.Job.location.ilike(f"%{location}%")
        )

    return (
        query
        .order_by(models.Job.created_at.desc())
        .all()
    )


# ---------------------------------------------------------
# GET CURRENT RECRUITER'S JOBS
# ---------------------------------------------------------
@router.get(
    "/mine",
    response_model=List[schemas.JobOut],
)
def list_my_jobs(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        auth_utils.require_role(models.RoleEnum.recruiter)
    ),
):
    """
    Return only jobs posted by the currently authenticated recruiter.

    The recruiter is determined from the JWT token by FastAPI.
    The frontend does not need to decode the token or filter jobs
    itself.
    """

    jobs = (
        db.query(models.Job)
        .filter(
            models.Job.recruiter_id == current_user.id
        )
        .order_by(models.Job.created_at.desc())
        .all()
    )

    return jobs


# ---------------------------------------------------------
# GET SINGLE JOB
# ---------------------------------------------------------
@router.get(
    "/{job_id}",
    response_model=schemas.JobOut,
)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
):
    job = (
        db.query(models.Job)
        .filter(models.Job.id == job_id)
        .first()
    )

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found",
        )

    return job


# ---------------------------------------------------------
# UPDATE JOB
# ---------------------------------------------------------
@router.put(
    "/{job_id}",
    response_model=schemas.JobOut,
)
def update_job(
    job_id: int,
    job_in: schemas.JobCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        auth_utils.require_role(models.RoleEnum.recruiter)
    ),
):
    job = (
        db.query(models.Job)
        .filter(models.Job.id == job_id)
        .first()
    )

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found",
        )

    # Only the recruiter who created the job can edit it.
    if job.recruiter_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own job postings",
        )

    for key, value in job_in.dict().items():
        setattr(job, key, value)

    db.commit()
    db.refresh(job)

    return job


# ---------------------------------------------------------
# DELETE JOB
# ---------------------------------------------------------
@router.delete(
    "/{job_id}",
    status_code=204,
)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        auth_utils.require_role(models.RoleEnum.recruiter)
    ),
):
    job = (
        db.query(models.Job)
        .filter(models.Job.id == job_id)
        .first()
    )

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found",
        )

    # Only the recruiter who created the job can delete it.
    if job.recruiter_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only delete your own job postings",
        )

    db.delete(job)
    db.commit()

    return None
