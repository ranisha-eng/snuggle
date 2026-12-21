"""Routes used only by automated tests. main.py adds them only when APP_ENV is test."""

from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlmodel import Session, SQLModel, delete

from app import clock, email
from app.db import get_session
from app.models import Household, Pet, User
from app.security import hash_password

router = APIRouter(prefix="/test", tags=["test support"])

SAMPLE_EMAIL = "sam@example.com"
SAMPLE_PASSWORD = "sample-password"


class ClockRequest(BaseModel):
    today: date | None


def clear_data(session: Session) -> None:
    # Reversed, so rows that point to other rows are deleted first.
    for table in reversed(SQLModel.metadata.sorted_tables):
        session.exec(delete(table))


@router.post("/reset")
def reset(session: Session = Depends(get_session)):
    """Delete all data and go back to the real date."""
    clear_data(session)
    session.commit()
    clock.freeze(None)
    email.outbox.clear()
    return {"status": "ok"}


@router.post("/seed")
def seed(session: Session = Depends(get_session)):
    """Replace all data with the sample data."""
    clear_data(session)
    household = Household(name="Sample household")
    session.add(household)
    session.flush()
    session.add(
        User(
            household_id=household.id,
            name="Sam",
            email=SAMPLE_EMAIL,
            password_hash=hash_password(SAMPLE_PASSWORD),
        )
    )
    session.add_all(
        [
            Pet(household_id=household.id, name="Bruno", species="Dog", breed="Labrador"),
            Pet(household_id=household.id, name="Misty", species="Cat", breed="Siamese"),
            Pet(
                household_id=household.id,
                name="Coco",
                species="Other",
                breed="Rabbit",
                archived=True,
            ),
        ]
    )
    session.commit()
    return {"email": SAMPLE_EMAIL, "password": SAMPLE_PASSWORD}


@router.post("/clock")
def set_clock(body: ClockRequest):
    """Freeze today's date, or send null to use the real date."""
    clock.freeze(body.today)
    return {"today": clock.today()}


@router.get("/emails")
def list_emails():
    """Emails the app has sent since the last reset, oldest first."""
    return email.outbox
