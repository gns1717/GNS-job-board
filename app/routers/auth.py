from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from .. import models, schemas, auth_utils
from ..database import get_db


router = APIRouter(
    prefix="/auth",
    tags=["auth"],
)


# =========================================================
# SIGNUP
# =========================================================

@router.post(
    "/signup",
    response_model=schemas.UserOut,
    status_code=status.HTTP_201_CREATED,
)
def signup(
    user_in: schemas.UserCreate,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(models.User)
        .filter(models.User.email == user_in.email)
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    user = models.User(
        name=user_in.name,
        email=user_in.email,
        hashed_password=auth_utils.hash_password(
            user_in.password
        ),
        role=user_in.role,
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


# =========================================================
# LOGIN
# =========================================================

@router.post(
    "/login",
    response_model=schemas.Token,
)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    # OAuth2PasswordRequestForm uses "username".
    # We use the username field as the user's email.

    user = (
        db.query(models.User)
        .filter(models.User.email == form_data.username)
        .first()
    )

    if not user or not auth_utils.verify_password(
        form_data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={
                "WWW-Authenticate": "Bearer"
            },
        )

    # -----------------------------------------------------
    # Create JWT
    # -----------------------------------------------------

    access_token = auth_utils.create_access_token(
        data={
            "sub": str(user.id),
            "role": user.role.value,
        }
    )

    # -----------------------------------------------------
    # Return token + role to frontend
    # -----------------------------------------------------

    return schemas.Token(
        access_token=access_token,
        role=user.role,
    )
