"""User settings: lazy get-or-create with sensible defaults."""
from __future__ import annotations

from typing import Optional

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..models import User, UserPrefs, UserSettings
from ..schemas import UserSettingsOut
from . import aware, now_utc


def get_or_create_settings(db: Session, user: User) -> UserSettings:
    """Return the user's settings row, creating defaults if missing.

    Legacy users (created before settings existed, already verified) start at
    onboarding_step="name" so they still walk name -> companion -> goals ->
    reminder. Unverified users start at "verify".

    Safe under concurrent first requests: a lost race on INSERT is caught via
    a savepoint and the winner's row is returned.
    """
    row = db.get(UserSettings, user.id)
    if row is not None:
        return row

    row = UserSettings(
        user_id=user.id,
        onboarding_step="name" if user.verified else "verify",
    )
    try:
        with db.begin_nested():
            db.add(row)
            db.flush()
    except IntegrityError:
        db.expire_all()
        existing = db.get(UserSettings, user.id)
        if existing is None:  # pragma: no cover - defensive
            raise
        return existing
    db.commit()
    return row


def get_prefs(db: Session, user_id: str) -> Optional[UserPrefs]:
    return db.get(UserPrefs, user_id)


def _get_or_create_prefs(db: Session, user_id: str) -> UserPrefs:
    """The user's prefs row, created on first write. Does not commit."""
    row = db.get(UserPrefs, user_id)
    if row is not None:
        return row
    row = UserPrefs(user_id=user_id)
    try:
        with db.begin_nested():
            db.add(row)
            db.flush()
    except IntegrityError:
        db.expire_all()
        existing = db.get(UserPrefs, user_id)
        if existing is None:  # pragma: no cover - defensive
            raise
        return existing
    return row


def set_analysis_asked(db: Session, user_id: str, asked: bool) -> None:
    """Record that the person answered the feeling-suggestions question.

    Does not commit; the caller owns the transaction.
    """
    row = _get_or_create_prefs(db, user_id)
    if asked:
        if row.analysis_asked_at is None:
            row.analysis_asked_at = now_utc()
    else:
        row.analysis_asked_at = None


def analysis_asked(db: Session, user_id: str) -> bool:
    prefs = get_prefs(db, user_id)
    return bool(prefs is not None and prefs.analysis_asked_at is not None)


def analysis_allowed(db: Session, user: User) -> bool:
    """May buddy keep key words and mood scores for this person's entries?

    Only when they were asked and said yes. A consent that defaulted to on,
    and that nobody ever saw, does not count.
    """
    row = get_or_create_settings(db, user)
    return bool(row.consent_nlp) and analysis_asked(db, user.id)


def settings_out(db: Session, row: UserSettings) -> UserSettingsOut:
    return UserSettingsOut(
        display_name=row.display_name,
        companion=row.companion,
        topics=row.topics,
        reminder_time=row.reminder_time,
        reminder_days=row.reminder_days,
        reminders_enabled=row.reminders_enabled,
        region=row.region,
        tone=row.tone,
        consent_nlp=row.consent_nlp,
        consent_voice=row.consent_voice,
        consent_crash=row.consent_crash,
        analysis_asked=analysis_asked(db, row.user_id),
        onboarding_step=row.onboarding_step,
        onboarding_complete=row.onboarding_complete,
        updated_at=aware(row.updated_at),
    )
