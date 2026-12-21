import pytest
from sqlalchemy.exc import IntegrityError
from sqlmodel import select

from app.models import Household, User


def make_user(household_id, email="sam@example.com"):
    return User(household_id=household_id, name="Sam", email=email, password_hash="not-real")


@pytest.fixture
def household(session):
    household = Household(name="Sam's household")
    session.add(household)
    session.commit()
    return household


def test_save_household_and_user(session, household):
    session.add(make_user(household.id))
    session.commit()
    saved = session.exec(select(User)).one()
    assert saved.email == "sam@example.com"
    assert saved.household_id == household.id


def test_duplicate_email_is_refused(session, household):
    session.add(make_user(household.id))
    session.commit()
    session.add(make_user(household.id))
    with pytest.raises(IntegrityError, match="UNIQUE"):
        session.commit()


def test_unknown_household_is_refused(session):
    session.add(make_user(household_id=999))
    with pytest.raises(IntegrityError, match="FOREIGN KEY"):
        session.commit()
