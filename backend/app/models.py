"""Database tables. After changing this file, create a migration with Alembic."""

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
