from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlmodel import select

from app import clock
from app.config import load_settings
from app.main import create_app
from app.models import Household, User


def test_today_is_the_real_date_by_default():
    before = date.today()
    result = clock.today()
    assert before <= result <= date.today()


def test_clock_can_be_frozen_and_released(client):
    response = client.post("/test/clock", json={"today": "2026-12-10"})
    assert response.json() == {"today": "2026-12-10"}
    assert clock.today() == date(2026, 12, 10)

    client.post("/test/clock", json={"today": None})
    assert clock.today() != date(2026, 12, 10)


def test_seed_replaces_existing_data(client, session):
    session.add(Household(name="Old household"))
    session.commit()

    assert client.post("/test/seed").status_code == 200

    names = session.exec(select(Household.name)).all()
    assert names == ["Sample household"]


def test_reset_clears_data_and_clock(client, session):
    household = Household(name="Sam's household")
    session.add(household)
    session.commit()
    session.add(User(household_id=household.id, name="Sam", email="sam@example.com", password_hash="x"))
    session.commit()
    client.post("/test/clock", json={"today": "2000-01-01"})

    assert client.post("/test/reset").status_code == 200

    assert session.exec(select(User.id)).all() == []
    assert session.exec(select(Household.id)).all() == []
    assert clock.today() != date(2000, 1, 1)


@pytest.mark.parametrize("app_env", ["dev", "prod"])
@pytest.mark.parametrize("path", ["/test/reset", "/test/seed", "/test/clock"])
def test_test_routes_do_not_exist_outside_test(app_env, path):
    settings = load_settings({"APP_ENV": app_env, "SECRET_KEY": "a-long-random-value"})
    client = TestClient(create_app(settings))
    assert client.post(path, json={"today": None}).status_code == 404
