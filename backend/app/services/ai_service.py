"""
ai_service.py
─────────────
AI service powered by Ollama (local, free, private).
Replaces Groq entirely — all inference runs on your machine.

Ollama API endpoint: http://localhost:11434/api/chat
Model: deepseek-r1:1.5b (configurable via .env)

Public functions:
  generate_weekly_plan(user_profile)              → 7-day meal + workout plan
  analyze_nutrition(meal_description)             → calories, protein, carbs, fat
  generate_detailed_recipe(meal, diet, budget)    → full step-by-step recipe
  analyze_progress(user_profile, logs)            → AI coaching + adjustments
  generate_post_insight(content, products)        → community post AI tag
"""

from __future__ import annotations
import json
import logging
import httpx
from typing import Any, Dict, List

from fastapi import HTTPException, status
from app.config import settings

logger = logging.getLogger(__name__)

# ── Ollama API call ───────────────────────────────────────────────────────────

def _chat(system_prompt: str, user_prompt: str, timeout: int = 120) -> str:
    """
    Send a chat request to local Ollama.
    Uses the /api/chat endpoint with stream=False.
    Timeout is long because DeepSeek 1.5B on CPU takes time.
    """
    payload = {
        "model":  settings.ollama_model,
        "stream": False,
        "options": {
            "temperature": 0.7,
            "num_predict": 2048,
        },
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user",   "content": user_prompt},
        ],
    }

    try:
        response = httpx.post(
            f"{settings.ollama_base_url}/api/chat",
            json=payload,
            timeout=timeout,
        )
        response.raise_for_status()
        data = response.json()
        return data["message"]["content"].strip()

    except httpx.ConnectError:
        logger.error("Ollama not running at %s", settings.ollama_base_url)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Local AI is not running. Start Ollama with: ollama serve",
        )
    except httpx.TimeoutException:
        logger.error("Ollama request timed out")
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="AI took too long to respond. Try a shorter request or restart Ollama.",
        )
    except Exception as exc:
        logger.error("Ollama error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI service error: {str(exc)}",
        )


# ── JSON extractor ─────────────────────────────────────────────────────────────

def _extract_json(raw: str) -> Dict[str, Any]:
    """
    Extract JSON from model response.
    DeepSeek R1 sometimes wraps output in <think>...</think> tags — strip those.
    Also handles markdown code fences.
    """
    # Strip DeepSeek R1 thinking tags
    if "<think>" in raw and "</think>" in raw:
        raw = raw[raw.rfind("</think>") + 8:].strip()

    clean = raw
    if "```" in clean:
        for part in clean.split("```"):
            stripped = part.strip()
            if stripped.startswith("json"):
                stripped = stripped[4:].strip()
            if stripped.startswith("{"):
                clean = stripped
                break

    start = clean.find("{")
    end   = clean.rfind("}") + 1

    if start == -1 or end == 0:
        logger.error("No JSON found in AI response: %s", raw[:300])
        raise HTTPException(
            status_code=500,
            detail="AI returned unexpected format. Please try again.",
        )
    try:
        return json.loads(clean[start:end])
    except json.JSONDecodeError as exc:
        logger.error("JSON decode error: %s | raw: %s", exc, raw[:300])
        raise HTTPException(
            status_code=500,
            detail="AI returned malformed JSON. Please try again.",
        ) from exc


def _to_float(v: Any) -> float:
    try:
        return float(str(v).replace("g", "").replace("kcal", "").strip())
    except (ValueError, TypeError):
        return 0.0


# ── Health check ─────────────────────────────────────────────────────────────

def check_ollama_health() -> dict:
    """Check if Ollama is running and model is available."""
    try:
        resp = httpx.get(f"{settings.ollama_base_url}/api/tags", timeout=5)
        resp.raise_for_status()
        models = [m["name"] for m in resp.json().get("models", [])]
        model_available = any(settings.ollama_model in m for m in models)
        return {
            "ollama_running": True,
            "model": settings.ollama_model,
            "model_available": model_available,
            "available_models": models,
        }
    except Exception as exc:
        return {
            "ollama_running": False,
            "model": settings.ollama_model,
            "model_available": False,
            "error": str(exc),
        }


# ── 1. Full 7-day meal + workout plan ────────────────────────────────────────

def generate_weekly_plan(user_profile: Dict[str, Any]) -> Dict[str, Any]:
    system_prompt = (
        "You are BudgetFit AI, an expert personal trainer and certified nutritionist. "
        "You create complete, beginner-friendly, budget-conscious 7-day fitness and "
        "meal plans. Always respond with ONLY valid JSON — no markdown, no extra text, "
        "no thinking tags."
    )

    user_prompt = f"""
Create a complete 7-day personalised fitness and meal plan for:

Name:           {user_profile.get('name', 'User')}
Age:            {user_profile.get('age', 'unknown')}
Gender:         {user_profile.get('gender', 'unknown')}
Height:         {user_profile.get('height', 'unknown')} cm
Current weight: {user_profile.get('weight', 'unknown')} kg
Goal:           {user_profile.get('goal', 'general fitness')}
Diet type:      {user_profile.get('diet_type', 'non-veg')}
Workout type:   {user_profile.get('workout_type', 'home')}
Weekly budget:  ${user_profile.get('budget', 50)} USD

Respond ONLY with this exact JSON structure:
{{
  "weekly_diet_plan": {{
    "day_1": {{"day_name":"Monday","breakfast":"<meal>","lunch":"<meal>","dinner":"<meal>","snacks":"<snacks>","total_calories":1800,"water_intake_litres":2}},
    "day_2": {{"day_name":"Tuesday","breakfast":"<meal>","lunch":"<meal>","dinner":"<meal>","snacks":"<snacks>","total_calories":1800,"water_intake_litres":2}},
    "day_3": {{"day_name":"Wednesday","breakfast":"<meal>","lunch":"<meal>","dinner":"<meal>","snacks":"<snacks>","total_calories":1800,"water_intake_litres":2}},
    "day_4": {{"day_name":"Thursday","breakfast":"<meal>","lunch":"<meal>","dinner":"<meal>","snacks":"<snacks>","total_calories":1800,"water_intake_litres":2}},
    "day_5": {{"day_name":"Friday","breakfast":"<meal>","lunch":"<meal>","dinner":"<meal>","snacks":"<snacks>","total_calories":1800,"water_intake_litres":2}},
    "day_6": {{"day_name":"Saturday","breakfast":"<meal>","lunch":"<meal>","dinner":"<meal>","snacks":"<snacks>","total_calories":1800,"water_intake_litres":2}},
    "day_7": {{"day_name":"Sunday","breakfast":"<meal>","lunch":"<meal>","dinner":"<meal>","snacks":"<snacks>","total_calories":1800,"water_intake_litres":2}}
  }},
  "workout_plan": {{
    "monday":    {{"exercises":["exercise1","exercise2","exercise3"],"sets_reps":"3x12","duration_minutes":30,"focus":"upper body","notes":"beginner tip"}},
    "tuesday":   {{"exercises":["exercise1","exercise2","exercise3"],"sets_reps":"3x12","duration_minutes":30,"focus":"lower body","notes":"tip"}},
    "wednesday": {{"exercises":["light walk","stretching"],"sets_reps":"20 min","duration_minutes":20,"focus":"active recovery","notes":"Rest day"}},
    "thursday":  {{"exercises":["exercise1","exercise2","exercise3"],"sets_reps":"3x15","duration_minutes":35,"focus":"full body","notes":"tip"}},
    "friday":    {{"exercises":["exercise1","exercise2","exercise3"],"sets_reps":"3x15","duration_minutes":30,"focus":"cardio and core","notes":"tip"}},
    "saturday":  {{"exercises":["exercise1","exercise2"],"sets_reps":"3x10","duration_minutes":45,"focus":"strength","notes":"tip"}},
    "sunday":    {{"exercises":["rest or light walk"],"sets_reps":"20 min","duration_minutes":20,"focus":"recovery","notes":"Full rest recommended"}}
  }},
  "weekly_summary": {{
    "avg_daily_calories": 1800,
    "avg_daily_protein_g": 120,
    "estimated_weekly_cost_usd": 40,
    "shopping_list": ["item1 quantity","item2 quantity","item3 quantity"],
    "beginner_tips": ["tip1","tip2","tip3"]
  }}
}}

Rules: vary all 7 days, budget ${user_profile.get('budget', 50)}/week, diet={user_profile.get('diet_type','non-veg')}, workout={user_profile.get('workout_type','home')}.
"""
    raw = _chat(system_prompt, user_prompt, timeout=180)
    return _extract_json(raw)


# ── 2. Nutrition analysis ─────────────────────────────────────────────────────

def analyze_nutrition(meal_description: str) -> Dict[str, Any]:
    system_prompt = (
        "You are a registered dietitian. Estimate macro-nutrients accurately. "
        "Respond with ONLY valid JSON — no markdown, no extra text, no thinking tags."
    )
    user_prompt = f"""
Estimate macros for: "{meal_description}"

Respond ONLY with this JSON:
{{
  "calories": 400,
  "protein": 25,
  "carbs": 45,
  "fat": 12
}}
All values must be plain numbers with no units inside the value.
"""
    raw  = _chat(system_prompt, user_prompt, timeout=60)
    data = _extract_json(raw)
    return {
        "calories": _to_float(data.get("calories", 0)),
        "protein":  _to_float(data.get("protein",  0)),
        "carbs":    _to_float(data.get("carbs",    0)),
        "fat":      _to_float(data.get("fat",      0)),
    }


# ── 3. Detailed step-by-step recipe ──────────────────────────────────────────

def generate_detailed_recipe(
    meal_name: str,
    diet_type: str = "non-veg",
    budget: float = 10.0,
    servings: int = 2,
) -> Dict[str, Any]:
    system_prompt = (
        "You are a professional chef specialising in simple, affordable meals "
        "for fitness beginners. "
        "Always respond with ONLY valid JSON — no markdown, no extra text."
    )
    user_prompt = f"""
Create a detailed beginner-friendly recipe for: "{meal_name}"
Diet type: {diet_type}, Servings: {servings}, Budget: ~${budget:.2f}/serving

Respond ONLY with this JSON:
{{
  "recipe_name": "name",
  "description": "1-2 sentence description",
  "difficulty": "beginner",
  "ingredients": [
    {{"item":"ingredient","quantity":"amount","unit":"g","notes":"prep note"}}
  ],
  "instructions": [
    {{"step":1,"action":"clear instruction","duration_minutes":5}},
    {{"step":2,"action":"clear instruction","duration_minutes":10}}
  ],
  "nutrition_per_serving": {{
    "calories": 400,
    "protein_g": 30,
    "carbs_g": 40,
    "fat_g": 10,
    "fiber_g": 5
  }},
  "prep_time_minutes": 10,
  "cook_time_minutes": 20,
  "total_time_minutes": 30,
  "servings": {servings},
  "estimated_cost_usd": 5.0,
  "cooking_tips": ["tip1","tip2"],
  "storage_instructions": "how to store",
  "meal_prep_friendly": true
}}
"""
    raw = _chat(system_prompt, user_prompt, timeout=120)
    return _extract_json(raw)


# ── 4. Bi-weekly progress analysis ───────────────────────────────────────────

def analyze_progress(
    user_profile: Dict[str, Any],
    progress_logs: List[Dict[str, Any]],
) -> Dict[str, Any]:
    system_prompt = (
        "You are BudgetFit AI, a supportive fitness coach. "
        "Analyse progress honestly and give encouraging, actionable feedback. "
        "Always respond with ONLY valid JSON — no markdown, no extra text."
    )

    history_lines = [
        f"Check-in {i}: {log.get('check_in_date','?')} — {log.get('weight','?')} kg"
        for i, log in enumerate(progress_logs, 1)
    ]
    history_str     = "\n".join(history_lines) if history_lines else "No previous check-ins."
    starting_weight = progress_logs[0].get("weight", user_profile.get("weight", 0)) if progress_logs else user_profile.get("weight", 0)
    current_weight  = progress_logs[-1].get("weight", starting_weight) if progress_logs else starting_weight

    user_prompt = f"""
Analyse fitness progress:
Name: {user_profile.get('name','User')}, Goal: {user_profile.get('goal','fitness')}
Starting weight: {starting_weight} kg, Current: {current_weight} kg
History: {history_str}

Respond ONLY with this JSON:
{{
  "summary": "honest 2-3 sentence assessment",
  "weight_change_kg": {float(current_weight) - float(starting_weight)},
  "trend": "losing",
  "on_track": true,
  "motivation_message": "personalised message",
  "adjusted_calories": 1800,
  "adjusted_plan_notes": "what to change",
  "diet_adjustments": ["change1","change2"],
  "workout_adjustments": ["change1","change2"],
  "next_checkin_days": 14,
  "next_checkin_reminder": "Your next check-in is in 14 days. Keep going!"
}}
"""
    raw  = _chat(system_prompt, user_prompt, timeout=90)
    data = _extract_json(raw)
    data["weight_change_kg"] = _to_float(data.get("weight_change_kg", 0))
    return data


# ── 5. Community post AI insight ─────────────────────────────────────────────

def generate_post_insight(content: str, tagged_products: List[str]) -> str:
    """
    Generate a short AI motivational comment for a community post.
    Used to auto-add AI encouragement when a user shares their progress.
    """
    system_prompt = (
        "You are BudgetFit AI. Write a short, encouraging 1-2 sentence response "
        "to a user's fitness progress post. Be specific and motivating. "
        "Respond with plain text only — no JSON, no markdown."
    )
    products_str = ", ".join(tagged_products) if tagged_products else "no specific products"
    user_prompt = f"""
User's post: "{content}"
Products tagged: {products_str}

Write a short 1-2 sentence encouraging response.
"""
    try:
        return _chat(system_prompt, user_prompt, timeout=30)
    except Exception:
        return "Keep going — every step counts on your fitness journey!"