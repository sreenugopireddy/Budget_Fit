"""
token_service.py
────────────────
Token economy — check balance, deduct, write audit trail.
"""

from __future__ import annotations
from fastapi import HTTPException, status
from supabase import Client

TOKEN_COST: int = 1


def get_token_balance(db: Client, user_id: str) -> int:
    result = (
        db.table("users")
        .select("tokens")
        .eq("id", user_id)
        .single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found.")
    return int(result.data["tokens"])


def check_and_deduct_tokens(
    db: Client,
    user_id: str,
    action: str,
    cost: int = TOKEN_COST,
) -> int:
    """Deduct tokens and write audit. Returns new balance."""
    balance = get_token_balance(db, user_id)

    if balance < cost:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Token limit reached. Please upgrade your plan to continue.",
        )

    new_balance = balance - cost
    db.table("users").update({"tokens": new_balance}).eq("id", user_id).execute()
    db.table("token_usage").insert({
        "user_id":     user_id,
        "tokens_used": cost,
        "action":      action,
    }).execute()

    return new_balance