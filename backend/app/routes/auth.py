from __future__ import annotations
from pydantic import BaseModel, EmailStr
from fastapi import APIRouter, HTTPException, status
from supabase import Client

from app.database import get_db

router = APIRouter(prefix="/auth", tags=["Auth"])


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str


@router.post("/register", response_model=AuthResponse, status_code=201,
             summary="Register a new user (email + password)")
def register(payload: RegisterRequest):
    """
    Register a new user with email and password using Supabase Auth.
    After registration, call POST /users/create with profile details.
    """
    db: Client = get_db()

    # Sign up with Supabase Auth
    try:
        auth_response = db.auth.sign_up(
            {"email": payload.email, "password": payload.password}
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Registration failed: {str(e)}",
        )

    if not auth_response.user:
        raise HTTPException(
            status_code=status.HTTP_500_SERVER_ERROR,
            detail="Registration failed — no user returned.",
        )

    # Store auth_id (sub) in users table so we can link them
    user_record = {
        "email": payload.email,
        "name": payload.name,
        "auth_id": auth_response.user.id,
        "tokens": 20,
    }
    result = db.table("users").insert(user_record).execute()
    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_500_SERVER_ERROR,
            detail="User created in auth but failed to create profile.",
        )

    return AuthResponse(
        access_token=auth_response.session.access_token,
        user_id=auth_response.user.id,
    )


@router.post("/login", response_model=AuthResponse, summary="Login with email and password")
def login(payload: LoginRequest):
    """
    Login with email and password. Returns an access token (JWT).
    """
    db: Client = get_db()

    try:
        auth_response = db.auth.sign_in_with_password(
            {"email": payload.email, "password": payload.password}
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not auth_response.user or not auth_response.session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Login failed.",
        )

    return AuthResponse(
        access_token=auth_response.session.access_token,
        user_id=auth_response.user.id,
    )
