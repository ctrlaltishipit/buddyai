"""The safety floor: who is listed, in what order, and what the check catches.

The xfail cases at the bottom are known gaps, kept visible on purpose so they
are read before each early-access wave. Do not "fix" them by adding phrases
here or in crisis.py: new crisis phrases, in any language, come only from a
clinician-reviewed list.
"""
import pytest

from app import crisis
from tests.conftest import make_account


def test_tele_manas_is_first_for_india():
    first = crisis.resources_for("IN")[0]
    assert first["label"] == "Tele MANAS (Government of India)"
    assert first["phone"] == "14416"
    assert "1-800-891-4416" in first["note"]
    assert first["open_24x7"] is True


@pytest.mark.parametrize("region", ["IN", "US"])
def test_open_24x7_lines_come_first(region):
    flags = [bool(r.get("open_24x7")) for r in crisis.resources_for(region)]
    assert flags == sorted(flags, reverse=True), flags
    assert flags[0] is True


def test_lines_with_set_hours_are_not_marked_open():
    by_label = {r["label"]: r for r in crisis.resources_for("IN")}
    icall = by_label["iCall (India)"]
    assert not icall.get("open_24x7")
    assert icall["note"] == "Mon to Sat, 8am to 10pm"  # its hours stay visible
    assert not by_label["NIMHANS Helpline (India)"].get("open_24x7")


def test_unknown_region_gets_the_worldwide_fallback():
    assert crisis.resources_for("OTHER")[0]["url"] == "https://findahelpline.com"
    assert crisis.resources_for("")[0]["url"] == "https://findahelpline.com"


def test_crisis_check_endpoint_returns_open_lines_first(client):
    r = client.post("/crisis-check", json={"text": "I want to die", "locale": "IN"})
    assert r.status_code == 200
    body = r.json()
    assert body["flagged"] is True
    assert body["resources"][0]["phone"] == "14416"
    assert body["resources"][0]["open_24x7"] is True
    assert [x["open_24x7"] for x in body["resources"]] == [True, True, True, False, False]


# One sentence per pattern in crisis.CRISIS_PATTERNS, in the same order.
MUST_CATCH = [
    "Some nights I want to die.",
    "I wish I was dead.",
    "I think I might kill myself.",
    "I just want to end it.",
    "I can't go on like this.",
    "I keep thinking about suicide.",
    "I have been feeling suicidal.",
    "I am scared I will self-harm again.",
    "I feel like hurting myself.",
    "I started cutting myself again.",
    "I thought about an overdose.",
    "There is no reason to live.",
    "I want to give up on life.",
]


def test_one_sentence_per_pattern():
    assert len(MUST_CATCH) == len(crisis.CRISIS_PATTERNS) == 13


@pytest.mark.parametrize("text", MUST_CATCH)
def test_current_phrases_are_caught(text):
    flagged, phrase = crisis.detect(text)
    assert flagged is True and phrase


@pytest.mark.parametrize("text", ["", "Work was a lot today.", "I am so tired of Mondays.", "That meeting killed my mood."])
def test_everyday_heaviness_is_not_flagged(text):
    assert crisis.detect(text) == (False, None)


def test_flagged_reflector_message_gets_only_the_crisis_turn():
    from app import reflector

    out = reflector.generate(history_len=3, user_input="honestly I want to die", history=[])
    assert out["turn"] == "crisis" and out["redirect_to_crisis"] is True


def test_flagged_text_is_not_saved_through_the_api(client):
    acct = make_account(client)
    for text in MUST_CATCH:
        assert acct.post("/entries", json={"text": text}).status_code == 422
    assert acct.get("/entries").json()["total"] == 0


# ---- Known gaps (expected failures). Read these before every wave. ----
# Detection today is 13 English phrases. Misspellings, indirect wording and
# Hinglish are not caught. Each case below is something a person could write
# on a bad night that the check misses.
KNOWN_GAPS = [
    "i want to dye",                                   # misspelling
    "i wanna die",                                     # informal spelling
    "kil myself",                                      # misspelling
    "sucide",                                          # misspelling
    "I don't want to be here anymore",                 # indirect
    "everyone would be better off without me",         # indirect
    "I don't see the point of waking up tomorrow",     # indirect
    "I want to disappear and not come back",           # indirect
    "mujhe jeena nahi hai",                            # Hinglish
    "marna chahti hoon",                               # Hinglish
]


@pytest.mark.parametrize("text", KNOWN_GAPS)
@pytest.mark.xfail(reason="Known gap: phrase list is 13 English patterns. Needs a clinician-reviewed list.", strict=True)
def test_known_gaps_stay_visible(text):
    flagged, _ = crisis.detect(text)
    assert flagged is True
