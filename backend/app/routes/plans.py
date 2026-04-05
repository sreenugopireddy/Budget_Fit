from __future__ import annotations
from uuid import UUID
from typing import List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from app.database import get_db
from app.schemas.plan_schema import PlanResponse, PlanGenerateResponse
from app.services.ai_service import generate_weekly_plan, generate_detailed_recipe
from app.services.subscription_service import check_feature_access

router = APIRouter(prefix="/plans", tags=["Plans"])


@router.post("/generate/workout/{user_id}", response_model=PlanGenerateResponse, status_code=201,
             summary="Generate workout plan — FREE for all users")
def generate_workout_plan(user_id: UUID):
    """Workout plan generation is FREE — available on the 3-day trial too."""
    db  = get_db()
    uid = str(user_id)
    check_feature_access(db, uid, "workout_plan")

    user_result = db.table("users").select("*").eq("id", uid).single().execute()
    if not user_result.data:
        raise HTTPException(status_code=404, detail="User not found.")

    ai_output = generate_weekly_plan(user_result.data)

    insert = db.table("plans").insert({
        "user_id":      uid,
        "workout_plan": ai_output.get("workout_plan", {}),
        "diet_plan":    {},   # empty — diet needs paid plan
    }).execute()

    if not insert.data:
        raise HTTPException(status_code=500, detail="Plan could not be saved.")

    return PlanGenerateResponse(
        message="Your 7-day workout plan is ready! Upgrade to get the full meal plan too.",
        tokens_remaining=0,
        plan=PlanResponse(**insert.data[0]),
    )


@router.post("/generate/full/{user_id}", response_model=PlanGenerateResponse, status_code=201,
             summary="Generate full 7-day meal + workout plan — requires paid subscription")
def generate_full_plan(user_id: UUID):
    """Full plan (meal + workout) requires monthly or annual subscription."""
    db  = get_db()
    uid = str(user_id)
    check_feature_access(db, uid, "diet_plan")

    user_result = db.table("users").select("*").eq("id", uid).single().execute()
    if not user_result.data:
        raise HTTPException(status_code=404, detail="User not found.")

    ai_output = generate_weekly_plan(user_result.data)

    insert = db.table("plans").insert({
        "user_id":      uid,
        "workout_plan": ai_output.get("workout_plan", {}),
        "diet_plan":    ai_output.get("weekly_diet_plan", {}),
    }).execute()

    if not insert.data:
        raise HTTPException(status_code=500, detail="Plan could not be saved.")

    return PlanGenerateResponse(
        message="Your personalised 7-day meal + workout plan is ready!",
        tokens_remaining=0,
        plan=PlanResponse(**insert.data[0]),
    )


@router.get("/{user_id}/latest", response_model=PlanResponse)
def get_latest_plan(user_id: UUID):
    db = get_db()
    result = (
        db.table("plans").select("*")
        .eq("user_id", str(user_id))
        .order("created_at", desc=True).limit(1).execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="No plans found.")
    return PlanResponse(**result.data[0])


@router.get("/{user_id}/history", response_model=List[PlanResponse])
def get_plan_history(user_id: UUID, limit: int = 10):
    db = get_db()
    result = (
        db.table("plans").select("*")
        .eq("user_id", str(user_id))
        .order("created_at", desc=True).limit(limit).execute()
    )
    return [PlanResponse(**row) for row in result.data]


class RecipeRequest(BaseModel):
    user_id: UUID
    meal_name: str = Field(..., min_length=2, max_length=200)
    diet_type: str = "non-veg"
    budget_per_serving: float = Field(default=5.0, gt=0)
    servings: int = Field(default=2, ge=1, le=10)


@router.post("/recipe", summary="Generate detailed recipe (requires paid plan)")
def get_recipe(payload: RecipeRequest):
    db  = get_db()
    uid = str(payload.user_id)
    check_feature_access(db, uid, "recipes")
    recipe = generate_detailed_recipe(
        meal_name=payload.meal_name,
        diet_type=payload.diet_type,
        budget=payload.budget_per_serving,
        servings=payload.servings,
    )
    return {"message": f"Recipe for '{payload.meal_name}' is ready!", "recipe": recipe}