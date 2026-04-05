"""
subscription_service.py
────────────────────────
Subscription + access control service.

Plans:
  free_trial  → 3 days free, 1 AI plan, no chat/progress/recipes
  monthly     → ₹49/month, all features unlimited
  annual      → ₹499/year, all features + priority

Public functions:
  get_subscription(db, user_id)           → dict
  check_feature_access(db, user_id, feature) → bool (raises 402 if locked)
  create_razorpay_order(plan_id, user_id) → dict (order details for frontend)
  verify_and_activate(db, payload)        → dict (subscription record)
  get_days_remaining(db, user_id)         → int
"""

from __future__ import annotations
import hashlib
import hmac
import logging
from datetime import datetime, timezone
from typing import Any, Dict, Optional

import httpx
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)

# ── Plan definitions ──────────────────────────────────────────────────────────

PLANS = {
    "free_trial": {
        "name":          "Free Trial",
        "price_inr":     0,
        "duration_days": 3,
        "features": {
            # Free users get workout plan generation ONLY
            "workout_plan": True,   # FREE — generate workout plan
            "diet_plan":    False,  # PAID — 7-day meal plan
            "ai_chat":      False,  # PAID — RAG AI coach
            "nutrition":    False,  # PAID — nutrition analysis
            "progress":     False,  # PAID — progress check-ins
            "recipes":      False,  # PAID — detailed recipes
            "community":    True,   # FREE — read community feed
        },
    },
    "monthly": {
        "name":          "Monthly",
        "price_inr":     49,
        "duration_days": 30,
        "features": {
            "workout_plan": True,
            "diet_plan":    True,
            "ai_chat":      True,
            "nutrition":    True,
            "progress":     True,
            "recipes":      True,
            "community":    True,
        },
    },
    "annual": {
        "name":          "Annual",
        "price_inr":     499,
        "duration_days": 365,
        "features": {
            "workout_plan": True,
            "diet_plan":    True,
            "ai_chat":      True,
            "nutrition":    True,
            "progress":     True,
            "recipes":      True,
            "community":    True,
            "priority":     True,   # priority AI responses
        },
    },
}

FEATURE_PLAN_MAP = {
    "ai_chat":   ["monthly", "annual"],
    "progress":  ["monthly", "annual"],
    "recipes":   ["monthly", "annual"],
    "ai_plans":  ["free_trial", "monthly", "annual"],
    "community": ["free_trial", "monthly", "annual"],
}


# ── Subscription queries ──────────────────────────────────────────────────────

def get_subscription(db: Any, user_id: str) -> Dict[str, Any]:
    """
    Return the full subscription record for a user,
    enriched with human-readable status info.
    """
    result = (
        db.table("subscriptions")
        .select("*")
        .eq("user_id", user_id)
        .single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Subscription not found.")

    sub = result.data
    now = datetime.now(timezone.utc)

    # Determine effective status
    if sub["status"] == "trial":
        trial_end = datetime.fromisoformat(sub["trial_ends_at"].replace("Z", "+00:00"))
        days_left = max(0, (trial_end - now).days)
        active    = now < trial_end
    elif sub["status"] == "active":
        period_end = datetime.fromisoformat(sub["current_period_end"].replace("Z", "+00:00"))
        days_left  = max(0, (period_end - now).days)
        active     = now < period_end
    else:
        days_left = 0
        active    = False

    plan_info = PLANS.get(sub["plan_id"], {})

    return {
        **sub,
        "active":        active,
        "days_remaining": days_left,
        "plan_name":     plan_info.get("name", sub["plan_id"]),
        "features":      plan_info.get("features", {}),
    }


def get_days_remaining(db: Any, user_id: str) -> int:
    """Quick helper — returns days left on active subscription/trial."""
    try:
        sub = get_subscription(db, user_id)
        return sub["days_remaining"]
    except Exception:
        return 0


def check_feature_access(db: Any, user_id: str, feature: str) -> bool:
    """
    Raise HTTP 402 if the user's plan doesn't include `feature`.
    Call this at the start of any protected endpoint.

    Features: ai_chat | progress | recipes | ai_plans | community
    """
    sub = get_subscription(db, user_id)

    if not sub["active"]:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail={
                "error":   "subscription_expired",
                "message": "Your free trial has expired. Subscribe to continue.",
                "plans":   _get_plan_pricing(),
            },
        )

    features = sub.get("features", {})
    has_access = features.get(feature, False)

    if not has_access:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail={
                "error":   "feature_locked",
                "message": f"'{feature}' is available on Monthly (₹49) and Annual (₹499) plans.",
                "plans":   _get_plan_pricing(),
            },
        )

    return True


def _get_plan_pricing():
    return {
        plan_id: {"name": p["name"], "price_inr": p["price_inr"]}
        for plan_id, p in PLANS.items()
    }


# ── Razorpay integration ──────────────────────────────────────────────────────

def create_razorpay_order(
    plan_id: str,
    user_id: str,
    razorpay_key_id: str,
    razorpay_key_secret: str,
) -> Dict[str, Any]:
    """
    Create a Razorpay order for the chosen plan.
    Returns the order object that the frontend uses to open Razorpay checkout.
    """
    if plan_id not in PLANS:
        raise HTTPException(status_code=400, detail=f"Invalid plan: {plan_id}")

    plan      = PLANS[plan_id]
    amount_paise = int(plan["price_inr"] * 100)   # Razorpay uses paise

    payload = {
        "amount":   amount_paise,
        "currency": "INR",
        "notes": {
            "user_id": user_id,
            "plan_id": plan_id,
        },
    }

    try:
        response = httpx.post(
            "https://api.razorpay.com/v1/orders",
            json=payload,
            auth=(razorpay_key_id, razorpay_key_secret),
            timeout=30,
        )
        response.raise_for_status()
        order = response.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Razorpay order creation failed: %s", exc.response.text)
        raise HTTPException(
            status_code=502,
            detail="Payment gateway error. Please try again.",
        ) from exc

    return {
        "order_id":      order["id"],
        "amount":        order["amount"],
        "currency":      order["currency"],
        "plan_id":       plan_id,
        "plan_name":     plan["name"],
        "razorpay_key":  razorpay_key_id,
    }


def verify_and_activate(
    db: Any,
    user_id: str,
    plan_id: str,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
    razorpay_key_secret: str,
) -> Dict[str, Any]:
    """
    1. Verify the Razorpay payment signature (security — never skip this).
    2. Activate the subscription for the user.
    3. Write a payment record.
    4. Return updated subscription.
    """
    # ── Signature verification ─────────────────────────────────────────────
    body        = f"{razorpay_order_id}|{razorpay_payment_id}"
    expected    = hmac.new(
        razorpay_key_secret.encode(), body.encode(), hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(expected, razorpay_signature):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment verification failed. Signature mismatch.",
        )

    # ── Activate subscription ──────────────────────────────────────────────
    from datetime import timedelta
    plan       = PLANS[plan_id]
    now        = datetime.now(timezone.utc)
    period_end = now + timedelta(days=plan["duration_days"])

    sub_update = {
        "plan_id":               plan_id,
        "status":                "active",
        "current_period_start":  now.isoformat(),
        "current_period_end":    period_end.isoformat(),
        "razorpay_payment_id":   razorpay_payment_id,
        "updated_at":            now.isoformat(),
    }

    db.table("subscriptions").update(sub_update).eq("user_id", user_id).execute()

    # ── Write payment record ───────────────────────────────────────────────
    sub_result = (
        db.table("subscriptions").select("id").eq("user_id", user_id).single().execute()
    )
    sub_id = sub_result.data["id"] if sub_result.data else None

    db.table("payments").insert({
        "user_id":             user_id,
        "subscription_id":     sub_id,
        "plan_id":             plan_id,
        "amount_inr":          plan["price_inr"],
        "status":              "captured",
        "razorpay_order_id":   razorpay_order_id,
        "razorpay_payment_id": razorpay_payment_id,
        "razorpay_signature":  razorpay_signature,
    }).execute()

    return get_subscription(db, user_id)