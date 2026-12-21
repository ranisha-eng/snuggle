"""Database connection."""

from collections.abc import Iterator

from sqlalchemy import event
from sqlmodel import Session, create_engine

from app.config import settings

is_sqlite = settings.database_url.startswith("sqlite")

# FastAPI may use one connection from several threads, which SQLite blocks by default.
engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if is_sqlite else {},
)

if is_sqlite:

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        """SQLite ignores foreign keys unless each connection turns them on."""
        connection.execute("PRAGMA foreign_keys=ON")


def get_session() -> Iterator[Session]:
    """Give a route a database session and close it afterwards."""
    with Session(engine) as session:
        yield session
