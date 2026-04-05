from __future__ import annotations
from uuid import UUID
from typing import List
from fastapi import APIRouter, HTTPException
from app.database import get_db
from app.schemas.nutrition_schema import (
    NutritionAnalyzeRequest, NutritionAnalyzeResponse,
    NutritionLogResponse, NutritionResult,
)
from app.services.ai_service import analyze_nutrition
from app.services.subscription_service import check_feature_access

router = APIRouter(prefix="/nutrition", tags=["Nutrition"])


@router.post("/analyze", response_model=NutritionAnalyzeResponse, status_code=201,
             summary="Analyze meal macros (requires paid subscription)")
def analyze_meal(payload: NutritionAnalyzeRequest):
    db  = get_db()
    uid = str(payload.user_id)

    # Requires monthly or annual subscription
    check_feature_access(db, uid, "nutrition")

    macros = analyze_nutrition(payload.meal_description)

    log_result = db.table("nutrition_logs").insert({
        "user_id":          uid,
        "meal_description": payload.meal_description,
        "calories":         macros["calories"],
        "protein":          macros["protein"],
        "carbs":            macros["carbs"],
        "fat":              macros["fat"],
    }).execute()

    log_id = log_result.data[0]["id"] if log_result.data else None

    return NutritionAnalyzeResponse(
        message="Nutrition analysis complete!",
        tokens_remaining=0,
        nutrition=NutritionResult(meal_description=payload.meal_description, **macros),
        log_id=log_id,
    )


@router.get("/{user_id}/logs", response_model=List[NutritionLogResponse],
            summary="List nutrition logs")
def get_nutrition_logs(user_id: UUID, limit: int = 20):
    db = get_db()
    result = (
        db.table("nutrition_logs").select("*")
        .eq("user_id", str(user_id))
        .order("created_at", desc=True).limit(limit).execute()
    )
    return [NutritionLogResponse(**row) for row in result.data]


@router.get("/{user_id}/summary", summary="Today's macro totals")
def get_daily_summary(user_id: UUID):
    db = get_db()
    result = (
        db.table("nutrition_logs").select("calories,protein,carbs,fat")
        .eq("user_id", str(user_id))
        .gte("created_at", "now()::date").execute()
    )
    if not result.data:
        return {"user_id": str(user_id), "total_calories": 0,
                "total_protein": 0, "total_carbs": 0, "total_fat": 0, "entries": 0}
    t = {"calories": 0.0, "protein": 0.0, "carbs": 0.0, "fat": 0.0}
    for row in result.data:
        for k in t:
            t[k] += float(row.get(k) or 0)
    return {
        "user_id": str(user_id),
        "total_calories": round(t["calories"], 1),
        "total_protein":  round(t["protein"], 1),
        "total_carbs":    round(t["carbs"], 1),
        "total_fat":      round(t["fat"], 1),
        "entries": len(result.data),
    }