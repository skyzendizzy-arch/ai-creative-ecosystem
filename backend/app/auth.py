"""Account authentication for the local and public editions.

Local edition: auth is off until the first account is registered, and
that first local account is the machine owner's admin account.
Registration then closes by default (a stranger on the LAN must not
be able to mint an account); the operator can reopen it deliberately
with ACE_ALLOW_LOCAL_REGISTRATION=1.  When the first admin registers,
pre-auth rows (owner_id NULL) are backfilled to that admin once, so
the owner's existing data stays theirs and is never inherited by a
later non-admin account.
Public edition: auth is always required by the API guard and the first
registrant is an ordinary user.  An operator account can only be
created for a username configured server-side and only with the
separate operator secret.  Passwords use PBKDF2-HMAC-SHA256; random
session tokens are stored as hashes (HMAC hashes in public mode).
"""
from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone

from . import db
from .config import settings

USERNAME_RE = re.compile(r"^[a-zA-Z0-9_.-]{3,40}$")
SESSION_DAYS = 30

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, salt TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL
);
"""


def init_auth() -> None:
    with db.connect() as conn:
        conn.executescript(SCHEMA)


def _hash(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode(), bytes.fromhex(salt), 200_000).hex()


def user_count() -> int:
    with db.connect() as conn:
        return conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]


def _token_digest(token: str) -> str:
    if settings.session_secret:
        return hmac.new(
            settings.session_secret.encode(), token.encode(),
            hashlib.sha256).hexdigest()
    return hashlib.sha256(token.encode()).hexdigest()


# Tables whose rows carry an owner.  Backfilled to the first local
# admin so pre-auth data is claimed by the machine owner, once.
_OWNED_TABLES = ("projects", "executions", "workflows", "schedules",
                 "product_profiles", "product_packages",
                 "validation_events", "url_clip_jobs")


class RegistrationClosed(PermissionError):
    """Local registration is closed after the first account."""


def registration_open() -> bool:
    if settings.is_public:
        return True
    return user_count() == 0 or settings.allow_local_registration


def register(username: str, password: str, operator_secret: str = "") -> dict:
    if not USERNAME_RE.match(username):
        raise ValueError("Username 3-40 karakter: huruf, angka, _ . -")
    if len(password) < 8:
        raise ValueError("Kata sandi minimal 8 karakter.")
    salt = secrets.token_hex(16)
    user_id = db.new_id()
    try:
        with db.connect() as conn:
            # BEGIN IMMEDIATE serializes concurrent first registrations
            # so two racing sign-ups cannot both become admin.
            conn.execute("BEGIN IMMEDIATE")
            count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            if settings.is_public:
                is_operator_name = username in settings.operator_usernames
                if is_operator_name and not hmac.compare_digest(
                        operator_secret or "", settings.operator_secret):
                    # Refuse the registration entirely so a stranger cannot
                    # squat an operator username and later be mistaken for one.
                    raise ValueError(
                        "Username itu dicadangkan untuk operator layanan.")
                role = "admin" if is_operator_name else "user"
            else:
                if count > 0 and not settings.allow_local_registration:
                    raise RegistrationClosed(
                        "Pendaftaran akun baru di mesin ini sudah ditutup "
                        "setelah akun pemilik dibuat. Minta admin "
                        "membukanya bila kamu memang perlu akun.")
                role = "admin" if count == 0 else "user"
            conn.execute(
                "INSERT INTO users VALUES (?,?,?,?,?,?)",
                (user_id, username, _hash(password, salt), salt, role, db.now()))
            if not settings.is_public and count == 0:
                existing = {row[0] for row in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'")}
                for table in _OWNED_TABLES:
                    if table in existing:
                        conn.execute(
                            f"UPDATE {table} SET owner_id=? "
                            "WHERE owner_id IS NULL", (user_id,))
    except (ValueError, RegistrationClosed):
        raise
    except Exception:
        raise ValueError("Username sudah dipakai.")
    return {"id": user_id, "username": username, "role": role}


def user_by_id(user_id: str) -> dict | None:
    with db.connect() as conn:
        row = conn.execute(
            "SELECT id, username, role FROM users WHERE id=?",
            (user_id,)).fetchone()
    return dict(row) if row else None


def login(username: str, password: str) -> str | None:
    with db.connect() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE username=?", (username,)).fetchone()
    if not row or not hmac.compare_digest(
            _hash(password, row["salt"]), row["password_hash"]):
        return None
    token = secrets.token_urlsafe(32)
    expires = (datetime.now(timezone.utc)
               + timedelta(days=SESSION_DAYS)).isoformat()
    with db.connect() as conn:
        conn.execute("INSERT INTO sessions VALUES (?,?,?)",
                     (_token_digest(token),
                      row["id"], expires))
    return token


def user_for_token(token: str) -> dict | None:
    if not token:
        return None
    digest = _token_digest(token)
    with db.connect() as conn:
        row = conn.execute(
            "SELECT u.id, u.username, u.role, s.expires_at FROM sessions s "
            "JOIN users u ON u.id=s.user_id WHERE s.token_hash=?",
            (digest,)).fetchone()
    if not row or row["expires_at"] < db.now():
        return None
    return {"id": row["id"], "username": row["username"], "role": row["role"]}


def logout(token: str) -> None:
    digest = _token_digest(token)
    with db.connect() as conn:
        conn.execute("DELETE FROM sessions WHERE token_hash=?", (digest,))
