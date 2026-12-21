"""The shape of requests and responses."""

from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, StringConstraints
from pydantic_core import PydanticCustomError

from app.clock import today

# Lower case, so Sam@Example.com and sam@example.com are the same account.
Email = Annotated[EmailStr, AfterValidator(str.lower)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
NewPassword = Annotated[str, StringConstraints(min_length=8, max_length=128)]


class SignupRequest(BaseModel):
    name: Name
    email: Email
    password: NewPassword


class LoginRequest(BaseModel):
    email: Email
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class ForgotPasswordRequest(BaseModel):
    email: Email


class ResetPasswordRequest(BaseModel):
    token: Annotated[str, StringConstraints(max_length=200)]
    password: NewPassword


class AccountResponse(BaseModel):
    """What the frontend may know about a user. Never add the password hash."""

    id: int
    name: str
    email: str


Species = Literal["Dog", "Cat", "Other"]
Gender = Literal["Male", "Female"]
BloodGroup = Literal["Unknown", "DEA 1.1+", "DEA 1.1-", "Type A", "Type B"]


def empty_to_none(value: str) -> str | None:
    """A form sends an empty box as "", which means there is no value."""
    return value or None


def check_microchip(value: str) -> str | None:
    if value and not (len(value) == 15 and value.isascii() and value.isdigit()):
        raise PydanticCustomError("microchip", "Enter the 15 digits of the microchip number")
    return empty_to_none(value)


def check_birth_date(value: date) -> date:
    if value > today():
        raise PydanticCustomError("birth_date", "The birth date cannot be in the future")
    return value


def optional_text(max_length: int):
    limits = StringConstraints(strip_whitespace=True, max_length=max_length)
    return Annotated[str, limits, AfterValidator(empty_to_none)] | None


Microchip = Annotated[str, StringConstraints(strip_whitespace=True), AfterValidator(check_microchip)]
BirthDate = Annotated[date, AfterValidator(check_birth_date)]


class PetCreate(BaseModel):
    name: Name
    species: Species
    breed: optional_text(100) = None
    birth_date: BirthDate | None = None
    gender: Gender | None = None
    blood_group: BloodGroup = "Unknown"
    allergies: optional_text(1000) = None
    microchip: Microchip | None = None


class PetUpdate(PetCreate):
    """Every field may be left out. Name, species and blood group cannot be emptied."""

    # These defaults are never saved: edit_pet() uses only the fields that were sent.
    name: Name = ""
    species: Species = "Other"


class PetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    species: Species
    breed: str | None
    birth_date: date | None
    gender: Gender | None
    blood_group: BloodGroup
    allergies: str | None
    microchip: str | None
    archived: bool
