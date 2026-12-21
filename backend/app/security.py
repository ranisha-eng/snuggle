"""Password hashing, login tokens and the "who is logged in?" check."""

from datetime import UTC, datetime, timedelta

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends, Request, Response
from sqlmodel import Session

from app.config import settings
from app.db import get_session
from app.errors import AppError
from app.models import User

COOKIE_NAME = "snuggle_session"
SESSION_LENGTH = timedelta(days=7)
ALGORITHM = "HS256"

_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


# Checked when an email is unknown, so both kinds of failed login take as long.
_UNKNOWN_USER_HASH = hash_password("no user has this password")


def check_password(password: str, password_hash: str | None) -> bool:
    try:
        matches = _hasher.verify(password_hash or _UNKNOWN_USER_HASH, password)
    except (VerificationError, InvalidHashError):
        return False
    return matches and password_hash is not None


def create_token(user_id: int) -> str:
    # Uses the real time, not clock.today(), so freezing the date cannot break logins.
    expires = datetime.now(UTC) + SESSION_LENGTH
    return jwt.encode({"sub": str(user_id), "exp": expires}, settings.secret_key, ALGORITHM)


def read_token(token: str) -> int | None:
    """Return the user id, or None if the token is changed, expired or not ours."""
    try:
        claims = jwt.decode(
            token, settings.secret_key, algorithms=[ALGORITHM], options={"require": ["sub", "exp"]}
        )
        return int(claims["sub"])
    except (jwt.InvalidTokenError, ValueError):
        return None


def _cookie_options() -> dict:
    # httponly: page scripts cannot read it. secure: sent over HTTPS only.
    return {"httponly": True, "samesite": "lax", "secure": settings.app_env == "prod", "path": "/"}


def set_login_cookie(response: Response, user_id: int) -> None:
    response.set_cookie(
        COOKIE_NAME,
        create_token(user_id),
        max_age=int(SESSION_LENGTH.total_seconds()),
        **_cookie_options(),
    )


def clear_login_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, **_cookie_options())


def get_current_user(request: Request, session: Session = Depends(get_session)) -> User:
    """Use in every route that needs a logged-in user."""
    user_id = read_token(request.cookies.get(COOKIE_NAME, ""))
    user = session.get(User, user_id) if user_id is not None else None
    if user is None:
        raise AppError(401, "not_logged_in", "Log in to continue")
    return user
