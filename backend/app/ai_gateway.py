"""Quota and budget gate for every public-edition model call.

The ledger deliberately stores only accounting metadata: owner, UTC
period, feature name, provider/model labels, character counts, and
estimated token units.  It never stores prompts, briefs, outputs, or
provider keys.  A reservation is written before the provider call so
concurrent requests cannot all pass the same remaining quota; failed
provider calls are marked failed and do not consume the user's quota.
"""
from __future__ import annotations

import math
import sqlite3
from datetime import datetime, timedelta, timezone

from . import db, providers
from .config import settings


class QuotaExceeded(providers.ProviderUnavailable):
    """A plain-language refusal raised before any provider call."""


def _period(now: datetime | None = None) -> tuple[str, datetime]:
    current = now or datetime.now(timezone.utc)
    period = current.date().isoformat()
    reset = datetime.combine(
        current.date() + timedelta(days=1),
        datetime.min.time(), tzinfo=timezone.utc)
    return period, reset


def _estimated_units(input_chars: int, output_tokens: int) -> int:
    return max(1, math.ceil(input_chars / 4)) + max(0, output_tokens)


def _message(code: str, language: str) -> str:
    english = language.strip().lower() == "english"
    if code == "quota_exceeded":
        return (
            "Your AI allowance for today is used up. It resets tomorrow; "
            "tools that do not use AI can still be used."
            if english else
            "Jatah AI kamu hari ini sudah habis. Jatahnya terisi lagi "
            "besok; tool yang tidak memakai AI tetap bisa dipakai.")
    if code == "budget_exhausted":
        return (
            "The shared AI allowance for today is used up, so new AI "
            "work is paused until tomorrow. No result was invented."
            if english else
            "Jatah AI bersama hari ini sudah habis, jadi pekerjaan AI "
            "baru berhenti dulu sampai besok. Tidak ada hasil karangan.")
    if code == "input_too_long":
        return (
            "That text is too long for the shared AI allowance. "
            "Shorten it, then try again."
            if english else
            "Tulisan itu terlalu panjang untuk jatah AI bersama. "
            "Pendekkan dulu, lalu coba lagi.")
    return (
        "Sign in first so your AI allowance can be counted fairly."
        if english else
        "Masuk dulu ya, supaya jatah AI kamu bisa dihitung dengan adil.")


def usage_status(owner_id: str) -> dict:
    """Safe allowance status for the signed-in public user."""
    period, reset = _period()
    with db.connect() as conn:
        row = conn.execute(
            "SELECT COUNT(*) AS requests, "
            "COALESCE(SUM(estimated_units), 0) AS units "
            "FROM ai_usage WHERE owner_id=? AND period=? "
            "AND status IN ('reserved', 'completed')",
            (owner_id, period)).fetchone()
    used_requests = int(row["requests"] or 0)
    used_units = int(row["units"] or 0)
    return {
        "edition": settings.edition,
        "period": period,
        "resets_at": reset.isoformat(),
        "requests_used": used_requests,
        "requests_limit": settings.public_daily_ai_requests,
        "requests_remaining": max(
            0, settings.public_daily_ai_requests - used_requests),
        "units_used": used_units,
        "units_limit": settings.public_daily_ai_units,
        "units_remaining": max(
            0, settings.public_daily_ai_units - used_units),
    }


def _reserve(owner_id: str, feature: str, input_chars: int,
             language: str) -> tuple[str, int]:
    period, _reset = _period()
    units = _estimated_units(
        input_chars, settings.public_ai_max_output_tokens)
    usage_id = db.new_id()
    # BEGIN IMMEDIATE makes the check + reservation one writer at a
    # time on SQLite.  PostgreSQL will replace this in a later phase.
    conn = sqlite3.connect(settings.db_path, timeout=30)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("BEGIN IMMEDIATE")
        user = conn.execute(
            "SELECT COUNT(*) AS requests, "
            "COALESCE(SUM(estimated_units), 0) AS units "
            "FROM ai_usage WHERE owner_id=? AND period=? "
            "AND status IN ('reserved', 'completed')",
            (owner_id, period)).fetchone()
        if (int(user["requests"] or 0) + 1
                > settings.public_daily_ai_requests
                or int(user["units"] or 0) + units
                > settings.public_daily_ai_units):
            conn.rollback()
            raise QuotaExceeded(
                _message("quota_exceeded", language),
                code="quota_exceeded")
        global_row = conn.execute(
            "SELECT COALESCE(SUM(estimated_units), 0) AS units "
            "FROM ai_usage WHERE period=? "
            "AND status IN ('reserved', 'completed')",
            (period,)).fetchone()
        if int(global_row["units"] or 0) + units \
                > settings.public_daily_budget_units:
            conn.rollback()
            raise QuotaExceeded(
                _message("budget_exhausted", language),
                code="budget_exhausted")
        conn.execute(
            "INSERT INTO ai_usage (id, owner_id, period, feature, "
            "input_chars, estimated_units, status, created_at) "
            "VALUES (?,?,?,?,?,?,?,?)",
            (usage_id, owner_id, period, feature[:80], input_chars,
             units, "reserved", db.now()))
        conn.commit()
    finally:
        conn.close()
    return usage_id, units


def _finish(usage_id: str, status: str, provider: str = "",
            model: str = "", output_chars: int = 0) -> None:
    units = None
    if status == "completed":
        # Reconcile the reservation with the actual output size.  The
        # output text itself is not stored in the ledger.
        with db.connect() as conn:
            row = conn.execute(
                "SELECT input_chars FROM ai_usage WHERE id=?",
                (usage_id,)).fetchone()
        if row:
            units = _estimated_units(
                int(row["input_chars"] or 0),
                max(1, math.ceil(output_chars / 4)))
    with db.connect() as conn:
        if units is None:
            conn.execute(
                "UPDATE ai_usage SET status=?, provider=?, model=?, "
                "output_chars=?, finished_at=? WHERE id=?",
                (status, provider, model, output_chars, db.now(), usage_id))
        else:
            conn.execute(
                "UPDATE ai_usage SET status=?, provider=?, model=?, "
                "output_chars=?, estimated_units=?, finished_at=? "
                "WHERE id=?",
                (status, provider, model, output_chars, units,
                 db.now(), usage_id))


async def generate(user: dict | None, feature: str, system: str,
                   user_text: str,
                   language: str = "Bahasa Indonesia") -> tuple[str, str, str]:
    """Run one central model call through quota + budget checks."""
    if not settings.is_public:
        raise RuntimeError("AI gateway hanya untuk mode publik.")
    if not user or not user.get("id"):
        raise QuotaExceeded(
            _message("login_required", language), code="login_required")
    input_chars = len(system) + len(user_text)
    if input_chars > settings.public_ai_max_input_chars:
        raise QuotaExceeded(
            _message("input_too_long", language), code="input_too_long")
    usage_id, _units = _reserve(
        str(user["id"]), feature, input_chars, language)
    try:
        output, provider, model = await providers.generate(
            system, user_text,
            max_output_tokens=settings.public_ai_max_output_tokens)
    except Exception:
        _finish(usage_id, "failed")
        raise
    _finish(usage_id, "completed", provider, model, len(output))
    return output, provider, model
