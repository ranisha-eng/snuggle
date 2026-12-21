"""Routes used only by automated tests. main.py adds them only when APP_ENV is test."""

from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlmodel import Session, SQLModel, delete

from app import clock
from app.db import get_session
from app.models import Household

router = APIRouter(prefix="/test", tags=["test support"])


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
    return {"status": "ok"}


@router.post("/seed")
def seed(session: Session = Depends(get_session)):
    """Replace all data with the sample data."""
    clear_data(session)
    household = Household(name="Sample household")
    session.add(household)
    session.commit()
    return {"household_id": household.id}


@router.post("/clock")
def set_clock(body: ClockRequest):
    """Freeze today's date, or send null to use the real date."""
    clock.freeze(body.today)
    return {"today": clock.today()}
