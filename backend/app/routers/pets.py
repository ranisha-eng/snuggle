"""List, add, view, edit, archive, restore and delete pets."""

from fastapi import APIRouter, Depends
from sqlmodel import Session, col, func, or_, select

from app.db import get_session
from app.errors import AppError
from app.models import Pet, User
from app.schemas import PetCreate, PetResponse, PetUpdate, Species
from app.security import get_current_user
from app.services.pets import get_pet_or_404, is_only_active_pet

router = APIRouter(prefix="/pets", tags=["pets"])


def save(session: Session, pet: Pet) -> Pet:
    session.add(pet)
    session.commit()
    session.refresh(pet)
    return pet


@router.get("", response_model=list[PetResponse])
def list_pets(
    search: str = "",
    species: Species | None = None,
    archived: bool = False,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """The household's active pets, or its archived ones. Search looks at name and breed."""
    query = select(Pet).where(Pet.household_id == user.household_id, Pet.archived == archived)
    if species:
        query = query.where(Pet.species == species)
    if text := search.strip():
        # autoescape: treat % and _ as normal characters, not wildcards.
        query = query.where(
            or_(
                col(Pet.name).icontains(text, autoescape=True),
                col(Pet.breed).icontains(text, autoescape=True),
            )
        )
    return session.exec(query.order_by(func.lower(Pet.name), col(Pet.id))).all()


@router.post("", status_code=201, response_model=PetResponse)
def add_pet(
    body: PetCreate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    return save(session, Pet(household_id=user.household_id, **body.model_dump()))


@router.get("/{pet_id}", response_model=PetResponse)
def view_pet(pet: Pet = Depends(get_pet_or_404)):
    return pet


@router.patch("/{pet_id}", response_model=PetResponse)
def edit_pet(
    body: PetUpdate, pet: Pet = Depends(get_pet_or_404), session: Session = Depends(get_session)
):
    """Change only the fields that were sent."""
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(pet, field, value)
    return save(session, pet)


@router.post("/{pet_id}/archive", response_model=PetResponse)
def archive_pet(pet: Pet = Depends(get_pet_or_404), session: Session = Depends(get_session)):
    """Hide the pet but keep everything about it."""
    pet.archived = True
    return save(session, pet)


@router.post("/{pet_id}/restore", response_model=PetResponse)
def restore_pet(pet: Pet = Depends(get_pet_or_404), session: Session = Depends(get_session)):
    pet.archived = False
    return save(session, pet)


@router.delete("/{pet_id}", status_code=204)
def delete_pet(pet: Pet = Depends(get_pet_or_404), session: Session = Depends(get_session)):
    if is_only_active_pet(session, pet):
        raise AppError(409, "only_pet", "Add another pet before deleting your only one")
    session.delete(pet)
    session.commit()
