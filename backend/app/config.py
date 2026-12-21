"""Settings, read from environment variables or backend/.env."""

import os
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
VALID_ENVS = ("dev", "test", "prod")
SAMPLE_SECRET_KEY = "change-me"


@dataclass(frozen=True)
class Settings:
    app_env: str
    secret_key: str
    database_url: str
    upload_dir: str
    frontend_url: str
    cors_origins: list[str]


def load_settings(env: Mapping[str, str]) -> Settings:
    app_env = env.get("APP_ENV", "dev")
    if app_env not in VALID_ENVS:
        raise ValueError(f"APP_ENV must be one of {', '.join(VALID_ENVS)}, not '{app_env}'")

    secret_key = env.get("SECRET_KEY") or SAMPLE_SECRET_KEY
    if app_env == "prod" and secret_key == SAMPLE_SECRET_KEY:
        raise ValueError("Set SECRET_KEY to a long random value when APP_ENV is prod")

    origins = env.get("CORS_ORIGINS", "http://localhost:5173")
    return Settings(
        app_env=app_env,
        secret_key=secret_key,
        database_url=env.get("DATABASE_URL", "sqlite:///./snuggle.db"),
        upload_dir=env.get("UPLOAD_DIR", "./uploads"),
        frontend_url=env.get("FRONTEND_URL", "http://localhost:5173").rstrip("/"),
        cors_origins=[origin.strip() for origin in origins.split(",") if origin.strip()],
    )


# Real environment variables win over the .env file.
load_dotenv(BACKEND_DIR / ".env")
settings = load_settings(os.environ)
