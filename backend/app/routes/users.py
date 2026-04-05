from __future__ import annotations
from uuid import UUID
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from app.database import get_db
from app.schemas.user_schema import UserCreate, UserResponse
from app.services.subscription_service import check_feature_access
from app.services.agent_service import agent_chat
from app.config import settings
from jose import jwt, JWTError
import os

router = APIRouter(prefix="/users", tags=["Users"])
security = HTTPBearer()
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET")


def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SUPABASE_JWT_SECRET, algorithms=["HS256"])
        return payload["sub"]
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


@router.post("/create", response_model=UserResponse, status_code=201,
             summary="Create or update user profile (call after /auth/register)")
def create_user(payload: UserCreate, user_id: str = Depends(get_current_user_id)):
    db = get_db()
    record = {k: v for k, v in {
        "age": payload.age, "height": payload.height,
        "weight": payload.weight, "gender": payload.gender,
        "goal": payload.goal, "diet_type": payload.diet_type,
        "workout_type": payload.workout_type, "budget": payload.budget,
    }.items() if v is not None}
    result = db.table("users").update(record).eq("auth_id", user_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="User not found.")
    return UserResponse(**result.data[0])


@router.get("/{user_id}", response_model=UserResponse, summary="Get user profile")
def get_user(user_id: UUID):
    db = get_db()
    result = db.table("users").select("*").eq("id", str(user_id)).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="User not found.")
    return UserResponse(**result.data)


@router.get("/{user_id}/subscription", summary="Check user subscription status")
def check_subscription(user_id: UUID):
    from app.services.subscription_service import get_subscription
    db = get_db()
    sub = get_subscription(db, str(user_id))
    return {
        "active":         sub["active"],
        "plan":           sub["plan_name"],
        "days_remaining": sub["days_remaining"],
        "features":       sub["features"],
    }


# ── Level 3 Agent Chat ────────────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role:    str
    content: str

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000,
                         description="Question about nutrition, diet, fitness, or products")
    history: Optional[List[ChatMessage]] = Field(
        default=[],
        description="Previous messages for multi-turn context (last 8 messages)"
    )


@router.post(
    "/chat/{user_id}",
    summary="Level 3 RAG Agent — intelligent multi-source chat (costs 1 token)"
)
def chat(user_id: str, payload: ChatRequest):
    """
    Level 3 intelligent RAG agent chat.

    Automatically routes to the best source for each question:
    - Personal questions  → user profile + plan + logs + progress
    - Science questions   → PDF knowledge base (FAISS vector search)
    - Product questions   → brand product catalog
    - Action requests     → guides the user on what to do
    - General questions   → combines all sources

    Example questions:
    - "What is creatine and should I take it?"        (knowledge)
    - "Is my current calorie intake right for my goal?" (personal)
    - "Which protein powder suits a vegetarian?"        (product)
    - "I can't eat eggs — update my plan"               (action)
    - "How does protein synthesis work?"                (knowledge)
    - "Am I eating enough protein based on my logs?"    (personal)
    """
    db = get_db()

    # Requires paid subscription
    check_feature_access(db, user_id, "ai_chat")

    # Convert history to plain dicts
    history_dicts = [
        {"role": m.role, "content": m.content}
        for m in (payload.history or [])
    ]

    # Run Level 3 agent
    response = agent_chat(
        user_id=user_id,
        message=payload.message,
        history=history_dicts,
        db=db,
        tokens_remaining=0,
    )

    return {
        "response":         response.answer,
        "query_type":       response.query_type,
        "sources_used":     response.sources_used,
        "rag_chunks_found": response.rag_chunks,
    }