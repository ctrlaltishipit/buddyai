"""Reflector turn generator: valence-aware validation, a mirror that reads the
message in front of it, and no repeated lines within a chat."""
from app import reflector


def _validate_turn(text, dominant=None):
    out = reflector.generate(history_len=0, user_input=text, dominant_emotion=dominant)
    assert out["turn"] == "validate" and not out["redirect_to_crisis"]
    return out["text"]


def test_positive_message_gets_positive_validation():
    for _ in range(20):
        text = _validate_turn("Today was actually kind of good, I felt calm for once")
        assert text in reflector._VALIDATE_POSITIVE_TEMPLATES
        assert "heavy" not in text


def test_negative_message_keeps_heavy_validation():
    for _ in range(20):
        text = _validate_turn("Everything feels heavy and I am so tired of it all")
        assert text in reflector._VALIDATE_TEMPLATES


def test_hedged_positive_is_not_treated_as_positive():
    for _ in range(20):
        text = _validate_turn("I guess today was good but I still feel anxious underneath")
        assert text in reflector._VALIDATE_TEMPLATES


def test_no_dashes_in_templates():
    for pool in (reflector._VALIDATE_TEMPLATES, reflector._VALIDATE_POSITIVE_TEMPLATES,
                 reflector._MIRROR_TEMPLATES, reflector._ASK_TEMPLATES, reflector._GREETING_TEMPLATES):
        for t in pool:
            assert "\u2014" not in t and "\u2013" not in t


def _mirror_turn(text, dominant=None):
    # history_len 1 is the mirror slot in the validate, mirror, ask rotation.
    out = reflector.generate(history_len=1, user_input=text, dominant_emotion=dominant)
    assert out["turn"] == "mirror" and not out["redirect_to_crisis"]
    return out["text"]


def test_mirror_reads_the_message_in_front_of_it():
    for _ in range(20):
        assert "anxiety" in _mirror_turn("I'm so worried about Monday")


def test_mirror_never_borrows_the_weeks_leaning():
    """A week that leaned toward joy must not turn a replayed meeting into joy."""
    for _ in range(30):
        text = _mirror_turn("I keep replaying a meeting from Friday", dominant="joy")
        assert "joy" not in text.lower()
        assert text == 'I\'m hearing a lot in this, especially when you mention "I keep replaying a meeting from Friday"'


def test_positive_check_ignores_the_weeks_leaning():
    for _ in range(20):
        out = reflector.generate(history_len=0, user_input="Everything feels heavy lately", dominant_emotion="joy")
        assert out["text"] in reflector._VALIDATE_TEMPLATES


def test_no_repeat_within_six_reflector_messages():
    """Walk a long chat: no reply repeats any of the six Reflector lines before it."""
    lines = [
        "Work has been a lot this week",
        "I'm so worried about Monday",
        "I keep replaying a meeting from Friday",
        "It was a long day and I am tired",
        "I feel anxious about the review",
        "Nothing really helped today",
    ]
    for _ in range(25):
        history = []
        said = []
        for i in range(18):
            user_text = lines[i % len(lines)] + " (%d)" % i
            out = reflector.generate(history_len=len(history), user_input=user_text, history=history)
            assert out["text"] not in said[-6:], (i, out["text"], said[-6:])
            said.append(out["text"])
            history.append({"role": "user", "text": user_text})
            history.append({"role": "reflector", "text": out["text"]})
