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


# ---------- Companion voices ----------

def test_each_companion_answers_in_its_own_voice():
    for name in reflector.COMPANIONS:
        voice = reflector._VOICES[name]
        for _ in range(10):
            out = reflector.generate(history_len=0, user_input="Everything feels heavy lately", companion=name)
            assert out["text"] in voice["validate"]
            out = reflector.generate(history_len=2, user_input="Work has been a lot this week", companion=name)
            assert out["turn"] == "ask" and out["text"] in voice["ask"]
            out = reflector.generate(history_len=0, user_input="hi", companion=name)
            assert out["text"] in voice["greeting"]


def test_voices_do_not_share_lines():
    seen = {}
    for name, voice in reflector._VOICES.items():
        for pool in voice.values():
            for line in pool:
                assert seen.setdefault(line, name) == name, line


def test_missing_or_unknown_companion_is_sage():
    for companion in (None, "nobody"):
        out = reflector.generate(history_len=0, user_input="Everything feels heavy lately", companion=companion)
        assert out["text"] in reflector._VALIDATE_TEMPLATES


def test_every_voice_line_is_safe_and_dash_free():
    for voice in reflector._VOICES.values():
        for pool in voice.values():
            assert len(pool) >= 3
            for line in pool:
                assert not reflector._violates(line), line
                assert "—" not in line and "–" not in line


def test_no_repeat_holds_for_every_companion():
    for name in reflector.COMPANIONS:
        for _ in range(10):
            history, said = [], []
            for i in range(18):
                user_text = "Work has been a lot this week (%d)" % i
                out = reflector.generate(history_len=len(history), user_input=user_text, history=history, companion=name)
                assert out["text"] not in said[-6:]
                said.append(out["text"])
                history.append({"role": "user", "text": user_text})
                history.append({"role": "reflector", "text": out["text"]})


def test_crisis_text_is_never_reflected_in_any_voice(client):
    for name in reflector.COMPANIONS:
        r = client.post("/reflector", json={"history": [], "user_input": "I think I might kill myself.", "companion": name})
        assert r.status_code == 200 and r.json()["redirect_to_crisis"] is True


def test_api_rejects_unknown_companion(client):
    r = client.post("/reflector", json={"history": [], "user_input": "hello there", "companion": "zeus"})
    assert r.status_code == 422


def test_landing_page_samples_are_real_replies():
    """The landing preview (src/app/lib/companion-voices.ts) quotes each voice word for word."""
    import pathlib
    import re as _re

    src = pathlib.Path(__file__).resolve().parents[2] / "src" / "app" / "lib" / "companion-voices.ts"
    text = src.read_text(encoding="utf-8")
    for name in reflector.COMPANIONS:
        block = _re.search(r"\n  %s: \{(.*?)\n  \}," % name, text, _re.S)
        assert block, name
        validate = _re.search(r'validate: "(.*?)",', block.group(1)).group(1)
        ask = _re.search(r'ask: "(.*?)",', block.group(1)).group(1)
        voice = reflector._VOICES[name]
        assert validate in voice["validate"], (name, validate)
        assert ask in voice["ask"], (name, ask)
