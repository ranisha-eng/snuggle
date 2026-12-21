"""Sends email. No real provider yet: add one here before the app goes live."""

import logging
from dataclasses import dataclass

from app.config import settings

logger = logging.getLogger(__name__)


@dataclass
class Email:
    to: str
    subject: str
    body: str


# Emails "sent" while APP_ENV is test, so tests can read them.
outbox: list[Email] = []


def send_email(to: str, subject: str, body: str) -> None:
    if settings.app_env == "test":
        outbox.append(Email(to, subject, body))
    elif settings.app_env == "dev":
        line = "-" * 60
        print(f"\n{line}\nTo: {to}\nSubject: {subject}\n\n{body}\n{line}\n", flush=True)
    else:
        # Never log the body: it may hold a private link.
        logger.error("Email '%s' was not sent: no email provider is set up", subject)
