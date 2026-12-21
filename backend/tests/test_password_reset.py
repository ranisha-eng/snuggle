import logging
from dataclasses import replace
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlmodel import select

from app import email
from app.main import app
from app.models import PasswordReset
from app.routers.auth import RESET_LINK_LENGTH

SAM = {"email": "sam@example.com", "password": "old-password"}
NEW_PASSWORD = "new-password"


@pytest.fixture(autouse=True)
def sam(client):
    client.post("/auth/signup", json=SAM | {"name": "Sam"})


def ask_for_link(client, address=SAM["email"]):
    """Ask for a link and return the token from the email."""
    assert client.post("/auth/forgot", json={"email": address}).status_code == 204
    return email.outbox[-1].body.split("#token=")[1].split()[0]


def reset(client, token, password=NEW_PASSWORD):
    return client.post("/auth/reset", json={"token": token, "password": password})


def log_in(client, password):
    return client.post("/auth/login", json={"email": SAM["email"], "password": password})


def assert_bad_link(response):
    assert response.status_code == 400
    assert response.json()["code"] == "bad_link"
    assert response.json()["message"] == "This link is invalid or has expired"


def test_reset_changes_the_password(client):
    token = ask_for_link(client, "SAM@example.com")
    assert email.outbox[-1].to == SAM["email"]
    assert "http://localhost:5173/reset-password#token=" in email.outbox[-1].body

    assert reset(client, token).status_code == 204
    assert log_in(client, SAM["password"]).status_code == 401
    assert log_in(client, NEW_PASSWORD).status_code == 200


def test_unknown_email_gets_the_same_reply_and_no_email(client):
    known = client.post("/auth/forgot", json={"email": SAM["email"]})
    unknown = client.post("/auth/forgot", json={"email": "nobody@example.com"})
    assert (known.status_code, known.content) == (unknown.status_code, unknown.content)
    assert [sent.to for sent in email.outbox] == [SAM["email"]]


def test_link_works_only_once(client):
    token = ask_for_link(client)
    reset(client, token)
    assert_bad_link(reset(client, token, "another-password"))
    assert log_in(client, NEW_PASSWORD).status_code == 200


def test_link_lasts_one_hour(client, session):
    token = ask_for_link(client)
    link = session.exec(select(PasswordReset)).one()
    assert RESET_LINK_LENGTH == timedelta(hours=1)
    assert timedelta(minutes=59) < link.expires_at - datetime.now(UTC) <= RESET_LINK_LENGTH

    link.expires_at = datetime.now(UTC) - timedelta(seconds=1)
    session.add(link)
    session.commit()
    assert_bad_link(reset(client, token))
    assert log_in(client, SAM["password"]).status_code == 200


def test_new_link_replaces_the_old_one(client):
    old = ask_for_link(client)
    new = ask_for_link(client)
    assert_bad_link(reset(client, old))
    assert reset(client, new).status_code == 204


@pytest.mark.parametrize("token", ["", "made-up"])
def test_made_up_link_is_refused(client, token):
    ask_for_link(client)
    assert_bad_link(reset(client, token))


def test_short_password_does_not_use_up_the_link(client):
    token = ask_for_link(client)
    response = reset(client, token, "1234567")
    assert response.status_code == 422
    assert list(response.json()["fields"]) == ["password"]
    assert reset(client, token).status_code == 204


def test_reset_ends_every_login(client):
    other_device = TestClient(app)
    log_in(other_device, SAM["password"])
    assert client.get("/account").status_code == 200
    assert other_device.get("/account").status_code == 200

    reset(TestClient(app), ask_for_link(client))
    assert client.get("/account").status_code == 401
    assert other_device.get("/account").status_code == 401

    log_in(client, NEW_PASSWORD)
    assert client.get("/account").status_code == 200


def test_reset_does_not_affect_other_users(client):
    other = TestClient(app)
    other.post("/auth/signup", json={"name": "Asha", "email": "asha@example.com", "password": "12345678"})
    reset(client, ask_for_link(client))
    assert other.get("/account").status_code == 200


def test_only_a_hash_of_the_token_is_stored(client, session):
    token = ask_for_link(client)
    assert token not in session.exec(select(PasswordReset.token_hash)).one()


def test_dev_prints_the_email(monkeypatch, capsys):
    monkeypatch.setattr(email, "settings", replace(email.settings, app_env="dev"))
    email.send_email("sam@example.com", "Hello", "secret-link")
    assert "secret-link" in capsys.readouterr().out


def test_prod_never_logs_the_link(monkeypatch, capsys, caplog):
    monkeypatch.setattr(email, "settings", replace(email.settings, app_env="prod"))
    with caplog.at_level(logging.DEBUG):
        email.send_email("sam@example.com", "Hello", "secret-link")
    assert "not sent" in caplog.text
    assert "secret-link" not in caplog.text + capsys.readouterr().out
