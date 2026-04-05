from __future__ import annotations
from uuid import UUID
from datetime import date, timedelta
from typing import List
from fastapi import APIRouter, HTTPException
from app.database import get_db
from app.schemas.progress_schema import (
    ProgressCheckInRequest, ProgressCheckInResponse,
    ProgressLogResponse, ProgressHistoryResponse,
)
from app.services.ai_service import analyze_progress
from app.services.subscription_service import check_feature_access

router = APIRouter(prefix="/progress", tags=["Progress Tracking"])


@router.post("/checkin", response_model=ProgressCheckInResponse, status_code=201,
             summary="Submit weight check-in + get AI coaching (requires paid subscription)")
def progress_checkin(payload: ProgressCheckInRequest):
    db  = get_db()
    uid = str(payload.user_id)

    user_result = db.table("users").select("*").eq("id", uid).single().execute()
    if not user_result.data:
        raise HTTPException(status_code=404, detail="User not found.")

    # Requires monthly or annual subscription
    check_feature_access(db, uid, "progress")

    history = (
        db.table("progress_logs").select("weight,check_in_date")
        .eq("user_id", uid).order("check_in_date", desc=False).execute()
    ).data or []

    all_logs    = history + [{"weight": payload.current_weight, "check_in_date": str(date.today())}]
    ai_analysis = analyze_progress(user_result.data, all_logs)
    feedback    = (ai_analysis.get("motivation_message","") + " " + ai_analysis.get("adjusted_plan_notes","")).strip()

    insert = db.table("progress_logs").insert({
        "user_id":       uid,
        "weight":        payload.current_weight,
        "check_in_date": str(date.today()),
        "ai_feedback":   feedback,
        "notes":         payload.notes,
    }).execute()

    if not insert.data:
        raise HTTPException(status_code=500, detail="Check-in failed to save.")

    db.table("users").update({"weight": payload.current_weight}).eq("id", uid).execute()

    return ProgressCheckInResponse(
        message="Check-in recorded! Here is your AI progress analysis.",
        tokens_remaining=0,
        log=ProgressLogResponse(**insert.data[0]),
        ai_analysis=ai_analysis,
    )


@router.get("/{user_id}/history", response_model=ProgressHistoryResponse,
            summary="All progress check-ins")
def get_progress_history(user_id: UUID):
    db = get_db()
    result = (
        db.table("progress_logs").select("*")
        .eq("user_id", str(user_id))
        .order("check_in_date", desc=False).execute()
    )
    logs = [ProgressLogResponse(**row) for row in result.data]
    return ProgressHistoryResponse(user_id=user_id, total_checkins=len(logs), logs=logs)


@router.get("/{user_id}/latest", response_model=ProgressLogResponse,
            summary="Latest check-in")
def get_latest_checkin(user_id: UUID):
    db = get_db()
    result = (
        db.table("progress_logs").select("*")
        .eq("user_id", str(user_id))
        .order("check_in_date", desc=True).limit(1).execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="No check-ins found.")
    return ProgressLogResponse(**result.data[0])


@router.get("/{user_id}/due", summary="Is a check-in due? (every 14 days)")
def check_if_due(user_id: UUID):
    db = get_db()
    result = (
        db.table("progress_logs").select("check_in_date")
        .eq("user_id", str(user_id))
        .order("check_in_date", desc=True).limit(1).execute()
    )
    if not result.data:
        return {"due": True, "message": "Time for your first check-in!", "days_until_due": 0}

    last  = date.fromisoformat(result.data[0]["check_in_date"])
    next_ = last + timedelta(days=14)
    today = date.today()
    days  = (next_ - today).days

    return {
        "due":               today >= next_,
        "message":           "Your 2-week check-in is due!" if today >= next_
                             else f"Next check-in in {days} days. Keep it up!",
        "last_checkin":      str(last),
        "next_checkin_date": str(next_),
        "days_until_due":    max(0, days),
    }