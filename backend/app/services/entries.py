"""Journal entry helpers shared by the entries + export routers."""
from __future__ import annotations

import re
from typing import List, Optional

from .. import nlp
from ..models import EntryEmotion, JournalEntry
from ..schemas import EmotionScore, EntryOut
from . import aware

MAX_EMOTIONS = 8


def word_count(text: str) -> int:
    return len(re.findall(r"\S+", text))


def apply_analysis(entry: JournalEntry, text: str, consent: bool) -> None:
    """Set the entry's text and the fields buddy works out from it.

    The word count is always kept. Mood scores and key words are kept only
    when the person has agreed to feeling suggestions (`consent`); otherwise
    they are stored as zero and empty, so the export shows exactly that.

    Callers run the crisis check first and never get here with flagged text.
    """
    entry.text = text
    entry.word_count = word_count(text)
    entry.is_crisis_flagged = False
    if consent:
        result = nlp.analyze(text)
        entry.sentiment = float(result["sentiment"])
        entry.intensity = float(result["intensity"])
        entry.keywords = list(result["keywords"])
    else:
        entry.sentiment = 0.0
        entry.intensity = 0.0
        entry.keywords = []


def set_emotions(
    entry: JournalEntry,
    user_id: str,
    client_emotions: Optional[List[EmotionScore]],
) -> None:
    """Replace the entry's feelings with the ones the person ticked.

    Only confirmed feelings are stored. A suggestion the person crossed out,
    or never touched, is not kept anywhere: there is no fallback to what the
    analyser read. An empty list clears the entry's feelings.
    """
    rows: List[EntryEmotion] = []
    for e in (client_emotions or [])[:MAX_EMOTIONS]:
        if not e.confirmed:
            continue
        rows.append(
            EntryEmotion(
                user_id=user_id,
                emotion=e.emotion,
                score=float(e.score),
                confirmed=True,
                source=e.source,
            )
        )
    entry.emotions = rows


def entry_out(entry: JournalEntry) -> EntryOut:
    return EntryOut(
        id=entry.id,
        created_at=aware(entry.created_at),
        updated_at=aware(entry.updated_at),
        template=entry.template,
        text=entry.text,
        word_count=entry.word_count,
        sentiment=entry.sentiment,
        intensity=entry.intensity,
        keywords=entry.keywords,
        is_crisis_flagged=entry.is_crisis_flagged,
        emotions=[
            EmotionScore(
                emotion=em.emotion,
                score=max(0.0, min(1.0, em.score)),
                confirmed=em.confirmed,
                source=em.source if em.source in ("ai", "user") else "ai",
            )
            for em in entry.emotions
        ],
    )
