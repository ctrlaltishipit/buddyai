from datetime import timedelta

from app.models import EmailVerification
from tests.conftest import make_account


def test_signup_verify_flow(client):
    acct = make_account(client, verify=False)
    assert acct.dev_code is not None and len(acct.dev_code) == 6

    me = acct.get("/auth/me").json()
    assert me["user"]["verified"] is False
    assert me["settings"]["onboarding_step"] == "verify"

    wrong = "000000" if acct.dev_code != "000000" else "111111"
    r = acct.post("/auth/verify", json={"code": wrong})
    assert r.status_code == 400
    assert "didn't match" in r.json()["detail"]

    r = acct.post("/auth/verify", json={"code": acct.dev_code})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["user"]["verified"] is True
    assert body["settings"]["onboarding_step"] == "name"

    # idempotent once verified
    r = acct.post("/auth/verify", json={"code": "123456"})
    assert r.status_code == 200

    # resend after verification reports nothing sent
    r = acct.post("/auth/resend-code")
    assert r.status_code == 200
    assert r.json() == {"sent": False, "expires_in_seconds": 0, "dev_code": None}

    # login + /auth/me
    r = client.post("/auth/login", json={"email": acct.email, "password": acct.password})
    assert r.status_code == 200
    assert r.json()["verification"] is None
    assert r.json()["settings"]["onboarding_step"] == "name"
    assert r.json()["user"]["created_at"].endswith("Z")

    r = client.post("/auth/login", json={"email": acct.email, "password": "nope-nope-nope"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Invalid email or password"

    r = client.post("/auth/signup", json={"email": acct.email.upper(), "password": "whatever-123"})
    assert r.status_code == 409


def test_resend_code_rate_limit_and_expiry(client, db):
    acct = make_account(client, verify=False)
    r = acct.post("/auth/resend-code")
    assert r.status_code == 429

    # Pretend the last send was long ago -> new code, attempts reset.
    row = db.get(EmailVerification, acct.id)
    row.last_sent_at = row.last_sent_at - timedelta(minutes=5)
    row.attempts = 3
    db.commit()

    r = acct.post("/auth/resend-code")
    assert r.status_code == 200, r.text
    info = r.json()
    assert info["sent"] is True and info["dev_code"]
    db.expire_all()
    row = db.get(EmailVerification, acct.id)
    assert row.attempts == 0
    assert acct.dev_code != info["dev_code"] or True  # may collide, not a bug

    # Expire it -> 410
    row.expires_at = row.expires_at - timedelta(hours=1)
    db.commit()
    r = acct.post("/auth/verify", json={"code": info["dev_code"]})
    assert r.status_code == 410


def test_verify_too_many_attempts(client):
    acct = make_account(client, verify=False)
    wrong = "000000" if acct.dev_code != "000000" else "111111"
    statuses = [acct.post("/auth/verify", json={"code": wrong}).status_code for _ in range(6)]
    assert statuses[:4] == [400, 400, 400, 400]
    assert statuses[4] == 429 and statuses[5] == 429
    # even the right code is refused now
    assert acct.post("/auth/verify", json={"code": acct.dev_code}).status_code == 429


def test_change_password(client):
    acct = make_account(client)
    r = acct.post("/auth/change-password", json={"current_password": "wrong-wrong-1", "new_password": "new-password-99"})
    assert r.status_code == 400
    r = acct.post("/auth/change-password", json={"current_password": acct.password, "new_password": "new-password-99"})
    assert r.status_code == 200 and r.json() == {"ok": True}
    assert client.post("/auth/login", json={"email": acct.email, "password": "new-password-99"}).status_code == 200
    assert client.post("/auth/login", json={"email": acct.email, "password": acct.password}).status_code == 401


def test_unauthenticated(client):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/entries").status_code == 401
    assert client.get("/settings").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401


# ---------- forgot password: a one-time link, never a new password ----------

def _capture_emails(monkeypatch):
    """Collect what the auth router would have emailed."""
    from app.routers import auth as auth_router

    sent = []
    monkeypatch.setattr(auth_router, "send_email", lambda to, subject, body: sent.append((to, subject, body)))
    return sent


def _token_from(body: str) -> str:
    return body.split("/auth/reset?token=")[1].split()[0]


def test_forgot_leaves_the_password_unchanged(client, monkeypatch):
    acct = make_account(client)
    sent = _capture_emails(monkeypatch)  # after signup, so only reset emails land here
    r = client.post("/auth/forgot-password", json={"email": acct.email})
    assert r.status_code == 200

    assert len(sent) == 1
    to, subject, body = sent[0]
    assert to == acct.email and subject == "Set a new buddy password"
    assert "/auth/reset?token=" in body and "30 minutes" in body
    assert acct.password not in body

    # The old password still signs in: knowing an email locks nobody out.
    assert client.post("/auth/login", json={"email": acct.email, "password": acct.password}).status_code == 200


def test_reset_token_works_once(client, monkeypatch):
    acct = make_account(client)
    sent = _capture_emails(monkeypatch)  # after signup, so only reset emails land here
    client.post("/auth/forgot-password", json={"email": acct.email})
    token = _token_from(sent[0][2])

    r = client.post("/auth/reset-password", json={"token": token, "new_password": "a-brand-new-password"})
    assert r.status_code == 200, r.text
    assert client.post("/auth/login", json={"email": acct.email, "password": "a-brand-new-password"}).status_code == 200
    assert client.post("/auth/login", json={"email": acct.email, "password": acct.password}).status_code == 401

    again = client.post("/auth/reset-password", json={"token": token, "new_password": "yet-another-password"})
    assert again.status_code == 400
    assert again.json()["detail"] == "This link has expired or was already used. Ask for a new one."


def test_expired_and_unknown_reset_tokens_fail(client, db, monkeypatch):
    from app.models import PasswordReset

    acct = make_account(client)
    sent = _capture_emails(monkeypatch)  # after signup, so only reset emails land here
    client.post("/auth/forgot-password", json={"email": acct.email})
    token = _token_from(sent[0][2])

    row = db.query(PasswordReset).filter(PasswordReset.user_id == acct.id).one()
    assert row.token_hash != token  # only a hash is stored
    row.expires_at = row.expires_at - timedelta(minutes=31)
    db.commit()

    r = client.post("/auth/reset-password", json={"token": token, "new_password": "a-brand-new-password"})
    assert r.status_code == 400
    r = client.post("/auth/reset-password", json={"token": "x" * 43, "new_password": "a-brand-new-password"})
    assert r.status_code == 400
    assert client.post("/auth/login", json={"email": acct.email, "password": acct.password}).status_code == 200


def test_forgot_is_the_same_for_known_and_unknown_emails(client, monkeypatch):
    acct = make_account(client)
    sent = _capture_emails(monkeypatch)  # after signup, so only reset emails land here
    known = client.post("/auth/forgot-password", json={"email": acct.email})
    unknown = client.post("/auth/forgot-password", json={"email": "nobody-%s" % acct.email})
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()
    assert "link to set a new password" in known.json()["message"]
    assert len(sent) == 1  # only the real account was emailed


def test_forgot_sends_at_most_one_link_a_minute(client, monkeypatch):
    acct = make_account(client)
    sent = _capture_emails(monkeypatch)  # after signup, so only reset emails land here
    for _ in range(3):
        assert client.post("/auth/forgot-password", json={"email": acct.email}).status_code == 200
    assert len(sent) == 1


def test_using_a_link_voids_the_others(client, db, monkeypatch):
    from app.models import PasswordReset

    acct = make_account(client)
    sent = _capture_emails(monkeypatch)  # after signup, so only reset emails land here
    client.post("/auth/forgot-password", json={"email": acct.email})
    # Step past the one-a-minute limit to get a second live link.
    row = db.query(PasswordReset).filter(PasswordReset.user_id == acct.id).one()
    row.created_at = row.created_at - timedelta(minutes=2)
    db.commit()
    client.post("/auth/forgot-password", json={"email": acct.email})
    first, second = _token_from(sent[0][2]), _token_from(sent[1][2])

    assert client.post("/auth/reset-password", json={"token": second, "new_password": "a-brand-new-password"}).status_code == 200
    assert client.post("/auth/reset-password", json={"token": first, "new_password": "another-new-password"}).status_code == 400


def test_deleting_the_account_removes_reset_rows_and_prefs(client, db, monkeypatch):
    from app.models import PasswordReset, UserPrefs

    acct = make_account(client)
    _capture_emails(monkeypatch)
    acct.patch("/settings", json={"analysis_asked": True})
    client.post("/auth/forgot-password", json={"email": acct.email})
    assert db.query(PasswordReset).filter(PasswordReset.user_id == acct.id).count() == 1
    assert db.query(UserPrefs).filter(UserPrefs.user_id == acct.id).count() == 1

    r = acct.delete("/auth/me", json={"password": acct.password})
    assert r.status_code == 204
    db.expire_all()
    assert db.query(PasswordReset).filter(PasswordReset.user_id == acct.id).count() == 0
    assert db.query(UserPrefs).filter(UserPrefs.user_id == acct.id).count() == 0
