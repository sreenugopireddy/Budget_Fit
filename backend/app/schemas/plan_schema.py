from __future__ import annotations
from uuid import UUID
from datetime import datetime
from typing import Any, Dict, Optional
from pydantic import BaseModel

class PlanResponse(BaseModel):
    id: UUID
    user_id: UUID
    diet_plan: Dict[str, Any]
    workout_plan: Dict[str, Any]
    created_at: datetime
    model_config = {"from_attributes": True}

class PlanGenerateResponse(BaseModel):
    message: str
    tokens_remaining: int
    plan: PlanResponse