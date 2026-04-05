"""
main.py
───────
BudgetFit v2 — AI Fitness & Nutrition SaaS Backend
Powered by Ollama (local, free, private) + Supabase

New in v2 vs v1:
  ✅ Ollama replaces Groq — zero API cost, fully offline
  ✅ Community feed — posts, likes, comments
  ✅ Product catalog — brand integration
  ✅ Brand analytics — posts tagging products
  ✅ AI health check endpoint

Run with:
  uvicorn app.main:app --reload
"""

from __future__ import annotations
import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.services.ai_service import check_ollama_health
from app.routes import users, plans, nutrition, progress, community, products, auth
from app.routes import knowledge
logging.basicConfig(
    level=logging.DEBUG if settings.app_debug else logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s — %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("BudgetFit v2 starting (env=%s)", settings.app_env)

    # Check Supabase credentials
    for name, val in {"SUPABASE_URL": settings.supabase_url, "SUPABASE_KEY": settings.supabase_key}.items():
        if not val:
            raise RuntimeError(f"Missing env var: {name}")

    # Check Ollama
    health = check_ollama_health()
    if not health["ollama_running"]:
        logger.warning("Ollama not running — start it with: ollama serve")
    elif not health["model_available"]:
        logger.warning("Model '%s' not found — run: ollama pull %s",
                       settings.ollama_model, settings.ollama_model)
    else:
        logger.info("Ollama running — model: %s", settings.ollama_model)

    logger.info("All systems ready.")
    yield
    logger.info("BudgetFit v2 shutting down.")


app = FastAPI(
    title="BudgetFit v2 — AI Fitness & Nutrition SaaS",
    description=(
        "Production-ready backend powered by local Ollama LLM (zero API cost). "
        "Features: 7-day AI meal plans, nutrition analysis, progress tracking, "
        "community feed, brand product catalog, and brand analytics."
    ),
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled exception: %s %s", request.method, request.url)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please try again."},
    )


# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(plans.router)
app.include_router(nutrition.router)
app.include_router(progress.router)
app.include_router(community.router)
app.include_router(products.router)
app.include_router(knowledge.router)

# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
def root():
    return {"service": "BudgetFit v2", "status": "healthy", "docs": "/docs"}


@app.get("/health", tags=["Health"])
def health():
    ollama = check_ollama_health()
    return {
        "status":        "ok" if ollama["ollama_running"] else "degraded",
        "environment":   settings.app_env,
        "ollama":        ollama,
    }
