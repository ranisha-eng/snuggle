"""The only place that decides what "today" is, so tests can freeze the date."""

from datetime import date

_frozen: date | None = None


def today() -> date:
    return _frozen or date.today()


def freeze(day: date | None) -> None:
    """Fix today's date for tests. Pass None to use the real date again."""
    global _frozen
    _frozen = day
