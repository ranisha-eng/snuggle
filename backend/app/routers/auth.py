"""Sign up, log in, log out and reset a forgotten password."""

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, Response
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, delete, select

from app.config import settings
from app.db import engine, get_session
from app.email import send_email
from app.errors import AppError
from app.models import Household, PasswordReset, User
from app.schemas import (
    AccountResponse,
    ForgotPasswordRequest,
    LoginRequest,
    ResetPasswordRequest,
    SignupRequest,
)
from app.security import (
    check_password,
    clear_login_cookie,
    create_reset_token,
    hash_password,
    hash_reset_token,
    set_login_cookie,
)

RESET_LINK_LENGTH = timedelta(hours=1)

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

    set_login_cookie(response, user)
    return user


@router.post("/login", response_model=AccountResponse)
def login(body: LoginRequest, response: Response, session: Session = Depends(get_session)):
    user = session.exec(select(User).where(User.email == body.email)).first()
    if not check_password(body.password, user.password_hash if user else None):
        # Same message for both cases, so nobody can find out which emails exist here.
        raise AppError(401, "wrong_login", "Email or password is incorrect")

    set_login_cookie(response, user)
    return user


@router.post("/logout", status_code=204)
def logout(response: Response):
    clear_login_cookie(response)


def email_reset_link(email: str) -> None:
    with Session(engine) as session:
        user = session.exec(select(User).where(User.email == email)).first()
        if user is None:
            return

        token = create_reset_token()
        # Only the newest link works.
        session.exec(delete(PasswordReset).where(PasswordReset.user_id == user.id))
        session.add(
            PasswordReset(
                user_id=user.id,
                token_hash=hash_reset_token(token),
                expires_at=datetime.now(UTC) + RESET_LINK_LENGTH,
            )
        )
        session.commit()

    # The part after # stays in the browser, so the token never reaches server logs.
    link = f"{settings.frontend_url}/reset-password#token={token}"
    send_email(
        to=email,
        subject="Reset your Snuggle password",
        body=f"Choose a new password here:\n{link}\n\n"
        "The link works once, for 1 hour. If you did not ask for it, ignore this email.",
    )


@router.post("/forgot", status_code=204)
def forgot_password(body: ForgotPasswordRequest, background: BackgroundTasks):
    # Runs after the reply is sent, so neither the reply nor its speed shows
    # whether the account exists.
    background.add_task(email_reset_link, body.email)


@router.post("/reset", status_code=204)
def reset_password(
    body: ResetPasswordRequest, response: Response, session: Session = Depends(get_session)
):
    # Finding and deleting the link in one action means it cannot be used twice.
    user_id = session.exec(
        delete(PasswordReset)
        .where(
            PasswordReset.token_hash == hash_reset_token(body.token),
            PasswordReset.expires_at > datetime.now(UTC),
        )
        .returning(PasswordReset.user_id)
    ).scalar_one_or_none()
    if user_id is None:
        raise AppError(400, "bad_link", "This link is invalid or has expired")

    user = session.get(User, user_id)
    user.password_hash = hash_password(body.password)
    user.session_version += 1  # ends every login, on every device
    session.add(user)
    session.commit()
    clear_login_cookie(response)
