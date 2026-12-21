"""Sign up, log in and log out."""

from fastapi import APIRouter, Depends, Response
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.db import get_session
from app.errors import AppError
from app.models import Household, User
from app.schemas import AccountResponse, LoginRequest, SignupRequest
from app.security import check_password, clear_login_cookie, hash_password, set_login_cookie

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", status_code=201, response_model=AccountResponse)
def signup(body: SignupRequest, response: Response, session: Session = Depends(get_session)):
    """Create a household and its first user, then log them in."""
    household = Household(name=f"{body.name}'s household")
    session.add(household)
    session.flush()  # gives the household its id without saving for good yet

    user = User(
        household_id=household.id,
        name=body.name,
        email=body.email,
        password_hash=hash_password(body.password),
    )
    session.add(user)
    try:
        session.commit()
    except IntegrityError:
        # The database refuses duplicate emails. Rolling back removes the household too.
        session.rollback()
        message = "An account with this email already exists"
        raise AppError(409, "email_taken", message, {"email": message}) from None

    set_login_cookie(response, user.id)
    return user


@router.post("/login", response_model=AccountResponse)
def login(body: LoginRequest, response: Response, session: Session = Depends(get_session)):
    user = session.exec(select(User).where(User.email == body.email)).first()
    if not check_password(body.password, user.password_hash if user else None):
        # Same message for both cases, so nobody can find out which emails exist here.
        raise AppError(401, "wrong_login", "Email or password is incorrect")

    set_login_cookie(response, user.id)
    return user


@router.post("/logout", status_code=204)
def logout(response: Response):
    clear_login_cookie(response)
