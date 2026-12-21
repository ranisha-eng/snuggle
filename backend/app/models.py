"""Database tables. After changing this file, create a migration with Alembic."""

from datetime import date, datetime

from sqlmodel import Field, SQLModel


class Household(SQLModel, table=True):
    """A family that shares the same pets."""

    id: int | None = Field(default=None, primary_key=True)
    name: str


class User(SQLModel, table=True):
    """A person who can log in. Each user belongs to one household."""

    id: int | None = Field(default=None, primary_key=True)
    household_id: int = Field(foreign_key="household.id", index=True)
    name: str
    email: str = Field(unique=True, index=True)
    password_hash: str
    # Raising this number ends every login the user has. See security.py.
    session_version: int = Field(default=0, sa_column_kwargs={"server_default": "0"})


class PasswordReset(SQLModel, table=True):
    """A password reset link that has not been used yet."""

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    token_hash: str = Field(unique=True, index=True)
    expires_at: datetime  # UTC


class Pet(SQLModel, table=True):
    """Allowed values for species, gender and blood group are in schemas.py."""

    id: int | None = Field(default=None, primary_key=True)
    household_id: int = Field(foreign_key="household.id", index=True)
    name: str
    species: str
    breed: str | None = None
    birth_date: date | None = None
    gender: str | None = None
    blood_group: str = "Unknown"
    allergies: str | None = None
    microchip: str | None = None
    archived: bool = False
