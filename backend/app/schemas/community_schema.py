from __future__ import annotations
from uuid import UUID
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field

class PostCreate(BaseModel):
    user_id: UUID
    content: str = Field(..., min_length=1, max_length=2000)
    image_url: Optional[str] = None
    weight_tag: Optional[float] = None
    product_ids: List[UUID] = []

class PostResponse(BaseModel):
    id: UUID
    user_id: UUID
    content: str
    image_url: Optional[str] = None
    weight_tag: Optional[float] = None
    likes: int
    created_at: datetime
    model_config = {"from_attributes": True}

class CommentCreate(BaseModel):
    user_id: UUID
    content: str = Field(..., min_length=1, max_length=1000)

class CommentResponse(BaseModel):
    id: UUID
    post_id: UUID
    user_id: UUID
    content: str
    created_at: datetime
    model_config = {"from_attributes": True}