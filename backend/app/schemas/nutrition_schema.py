from __future__ import annotations
from uuid import UUID
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

class NutritionAnalyzeRequest(BaseModel):
    user_id: UUID
    meal_description: str = Field(..., min_length=3, max_length=2000)

class NutritionResult(BaseModel):
    meal_description: str
    calories: float
    protein: float
    carbs: float
    fat: float

class NutritionLogResponse(BaseModel):
    id: UUID
    user_id: UUID
    meal_description: str
    calories: float
    protein: float
    carbs: float
    fat: float
    created_at: datetime
    model_config = {"from_attributes": True}

class NutritionAnalyzeResponse(BaseModel):
    message: str
    tokens_remaining: int
    nutrition: NutritionResult
    log_id: Optional[UUID] = None