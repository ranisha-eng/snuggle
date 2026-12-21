"""Shared test set-up. pytest loads this file before any test."""

import os
import tempfile
from pathlib import Path

# Set these before importing the app, so tests never touch your real database.
_temp_dir = tempfile.TemporaryDirectory(prefix="snuggle-tests-", ignore_cleanup_errors=True)
os.environ["APP_ENV"] = "test"
os.environ["SECRET_KEY"] = "only-for-automated-tests-0123456789"
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_temp_dir.name).as_posix()}/test.db"
os.environ["UPLOAD_DIR"] = str(Path(_temp_dir.name) / "uploads")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlmodel import Session, SQLModel  # noqa: E402

from app import clock, email, models  # noqa: E402, F401
from app.db import engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def clean_state():
    """Start every test with empty tables and the real date."""
    SQLModel.metadata.create_all(engine)
    email.outbox.clear()
    clock.freeze(None)
    yield
    clock.freeze(None)
    SQLModel.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def session():
    with Session(engine) as session:
        yield session


@pytest.fixture
def client():
    return TestClient(app)
