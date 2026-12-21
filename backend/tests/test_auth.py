from datetime import UTC, datetime, timedelta

import jwt
import pytest
from sqlmodel import select

from app import security
from app.config import settings
from app.models import Household, User

SAM = {"name": "Sam", "email": "sam@example.com", "password": "correct-horse"}


def sign_up(client, **changes):
    return client.post("/auth/signup", json=SAM | changes)


def log_in(client, email=SAM["email"], password=SAM["password"]):
    return client.post("/auth/login", json={"email": email, "password": password})


def test_signup_creates_user_and_household_and_logs_in(client, session):
    response = sign_up(client)
    assert response.status_code == 201
    assert response.json() == {"id": 1, "name": "Sam", "email": "sam@example.com"}
    assert client.get("/account").json() == response.json()

    user = session.exec(select(User)).one()
    assert session.get(Household, user.household_id).name == "Sam's household"


def test_password_is_stored_as_a_hash(client, session):
    sign_up(client)
    stored = session.exec(select(User.password_hash)).one()
    assert stored.startswith("$argon2")
    assert SAM["password"] not in stored


def test_login_cookie_is_protected(client):
    cookie = sign_up(client).headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "samesite=lax" in cookie


@pytest.mark.parametrize("email", ["sam@example.com", "SAM@Example.com"])
def test_duplicate_email_is_refused(client, session, email):
    sign_up(client)
    response = sign_up(client, email=email)
    assert response.status_code == 409
    assert response.json()["code"] == "email_taken"
    assert "email" in response.json()["fields"]
    # No empty household is left behind.
    assert len(session.exec(select(Household)).all()) == 1


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("password", "1234567"),
        ("password", "x" * 129),
        ("email", "not-an-email"),
        ("name", "   "),
    ],
)
def test_bad_signup_input_is_refused(client, session, field, value):
    response = sign_up(client, **{field: value})
    assert response.status_code == 422
    assert set(response.json()) == {"code", "message", "fields"}
    assert list(response.json()["fields"]) == [field]
    assert session.exec(select(User)).all() == []


def test_eight_character_password_is_accepted(client):
    assert sign_up(client, password="12345678").status_code == 201


def test_errors_never_repeat_the_password(client):
    assert "s3cret!" not in sign_up(client, password="s3cret!").text


def test_logout_then_login(client):
    sign_up(client)
    assert client.post("/auth/logout").status_code == 204
    assert client.get("/account").status_code == 401

    assert log_in(client, email="SAM@example.com").status_code == 200
    assert client.get("/account").json()["email"] == "sam@example.com"


def test_wrong_email_and_wrong_password_look_the_same(client):
    sign_up(client)
    client.post("/auth/logout")
    wrong_password = log_in(client, password="wrong-password")
    wrong_email = log_in(client, email="nobody@example.com")
    assert wrong_password.status_code == wrong_email.status_code == 401
    assert wrong_password.json() == wrong_email.json()
    assert client.get("/account").status_code == 401


def test_account_needs_login(client):
    response = client.get("/account")
    assert response.status_code == 401
    assert response.json()["code"] == "not_logged_in"


@pytest.mark.parametrize("problem", ["garbage", "wrong key", "expired", "deleted user"])
def test_bad_tokens_are_refused(client, problem):
    sign_up(client)
    soon = datetime.now(UTC) + timedelta(hours=1)
    past = datetime.now(UTC) - timedelta(hours=1)
    token = {
        "garbage": "not-a-token",
        "wrong key": jwt.encode({"sub": "1", "ver": 0, "exp": soon}, "another-key-that-is-long-enough-123", "HS256"),
        "expired": jwt.encode({"sub": "1", "ver": 0, "exp": past}, settings.secret_key, "HS256"),
        "deleted user": security.create_token(User(id=999, session_version=0)),
    }[problem]
    client.cookies.clear()
    client.cookies.set(security.COOKIE_NAME, token)
    assert client.get("/account").status_code == 401


def test_unknown_address_uses_the_error_shape(client):
    response = client.get("/nothing-here")
    assert response.status_code == 404
    assert set(response.json()) == {"code", "message", "fields"}


def test_sample_user_can_log_in(client):
    sample = client.post("/test/seed").json()
    assert log_in(client, **sample).status_code == 200
