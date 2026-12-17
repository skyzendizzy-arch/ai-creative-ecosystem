"""Optional multi-user authentication (local accounts, no external service).

Auth is OFF until the first account is registered; from then on every
/api route except health + auth requires a session token. Passwords are
stored as PBKDF2-HMAC-SHA256 hashes with per-user salts; session tokens
are random, stored hashed, and expire after 30 days.
"""
from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone

from . import db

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


def register(username: str, password: str) -> dict:
    if not USERNAME_RE.match(username):
        raise ValueError("Username 3-40 karakter: huruf, angka, _ . -")
    if len(password) < 8:
        raise ValueError("Kata sandi minimal 8 karakter.")
    salt = secrets.token_hex(16)
    role = "admin" if user_count() == 0 else "user"
    user_id = db.new_id()
    try:
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO users VALUES (?,?,?,?,?,?)",
                (user_id, username, _hash(password, salt), salt, role, db.now()))
    except Exception:
        raise ValueError("Username sudah dipakai.")
    return {"id": user_id, "username": username, "role": role}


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
                     (hashlib.sha256(token.encode()).hexdigest(),
                      row["id"], expires))
    return token


def user_for_token(token: str) -> dict | None:
    if not token:
        return None
    digest = hashlib.sha256(token.encode()).hexdigest()
    with db.connect() as conn:
        row = conn.execute(
            "SELECT u.id, u.username, u.role, s.expires_at FROM sessions s "
            "JOIN users u ON u.id=s.user_id WHERE s.token_hash=?",
            (digest,)).fetchone()
    if not row or row["expires_at"] < db.now():
        return None
    return {"id": row["id"], "username": row["username"], "role": row["role"]}


def logout(token: str) -> None:
    digest = hashlib.sha256(token.encode()).hexdigest()
    with db.connect() as conn:
        conn.execute("DELETE FROM sessions WHERE token_hash=?", (digest,))
