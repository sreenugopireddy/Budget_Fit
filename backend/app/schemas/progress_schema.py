from __future__ import annotations
from uuid import UUID
from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, Field

class ProgressCheckInRequest(BaseModel):
    user_id: UUID
    current_weight: float = Field(..., gt=0)
    notes: Optional[str] = Field(None, max_length=500)

class ProgressLogResponse(BaseModel):
    id: UUID
    user_id: UUID
    weight: float
    check_in_date: date
    ai_feedback: Optional[str] = None
    created_at: datetime
    model_config = {"from_attributes": True}

class ProgressCheckInResponse(BaseModel):
    message: str
    tokens_remaining: int
    log: ProgressLogResponse
    ai_analysis: dict

class ProgressHistoryResponse(BaseModel):
    user_id: UUID
    total_checkins: int
    logs: List[ProgressLogResponse]