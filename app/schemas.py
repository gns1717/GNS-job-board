from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr

from .models import RoleEnum, StatusEnum


# =========================================================
# USER
# =========================================================

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: RoleEnum = RoleEnum.applicant


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: RoleEnum

    class Config:
        from_attributes = True


# =========================================================
# AUTH TOKEN
# =========================================================

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: RoleEnum


# =========================================================
# JOB
# =========================================================

class JobCreate(BaseModel):
    title: str
    company: str
    description: Optional[str] = None
    location: Optional[str] = None
    link: Optional[str] = None


class JobOut(BaseModel):
    id: int
    title: str
    company: str
    description: Optional[str]
    location: Optional[str]
    link: Optional[str]
    recruiter_id: int
    created_at: datetime

    class Config:
        from_attributes = True


# =========================================================
# APPLICATION
# =========================================================

class ApplicationCreate(BaseModel):
    job_id: int


class ApplicationStatusUpdate(BaseModel):
    status: StatusEnum
    interview_time: Optional[datetime] = None


class ApplicationOut(BaseModel):
    id: int
    job_id: int
    applicant_id: int
    status: StatusEnum
    interview_time: Optional[datetime]
    created_at: datetime

    # Applicant information
    applicant_name: Optional[str] = None
    applicant_email: Optional[EmailStr] = None

    class Config:
        from_attributes = True

