from __future__ import annotations
from uuid import UUID
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


class UserCreate(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=1, max_length=120)
    age: Optional[int] = Field(None, ge=10, le=120)
    height: Optional[float] = Field(None, gt=0)
    weight: Optional[float] = Field(None, gt=0)
    gender: Optional[str] = Field(None, pattern="^(male|female|other)$")
    goal: Optional[str] = None
    diet_type: Optional[str] = None
    workout_type: Optional[str] = None
    budget: Optional[float] = Field(None, ge=0)

    @field_validator("goal", "diet_type", "workout_type", mode="before")
    @classmethod
    def lower(cls, v):
        return v.strip().lower() if v else v


class UserResponse(BaseModel):
    id: UUID
    email: str
    name: str
    age: Optional[int] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    gender: Optional[str] = None
    goal: Optional[str] = None
    diet_type: Optional[str] = None
    workout_type: Optional[str] = None
    budget: Optional[float] = None
    created_at: datetime

    model_config = {"from_attributes": True}