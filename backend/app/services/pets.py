"""Rules about pets that several routes share."""

from fastapi import Depends
from sqlmodel import Session, func, select

from app.db import get_session
from app.errors import AppError
from app.models import Pet, User
from app.security import get_current_user


def get_pet_or_404(
    pet_id: int,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> Pet:
    """Find a pet in the user's own household. Use in every route with a pet_id.

    Another household's pet gives the same error as one that does not exist,
    so nobody can find out which pets other people have.
    """
    pet = session.exec(
        select(Pet).where(Pet.id == pet_id, Pet.household_id == user.household_id)
    ).first()
    if pet is None:
        raise AppError(404, "pet_not_found", "Pet not found")
    return pet


def is_only_active_pet(session: Session, pet: Pet) -> bool:
    if pet.archived:
        return False
    active = session.exec(
        select(func.count())
        .select_from(Pet)
        .where(Pet.household_id == pet.household_id, Pet.archived == False)  # noqa: E712
    ).one()
    return active == 1
