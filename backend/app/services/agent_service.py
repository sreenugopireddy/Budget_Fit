"""
agent_service.py
────────────────
Level 3 — Intelligent multi-source RAG agent.

How it works:
  1. ROUTE  — classify the user's question into a query type
  2. GATHER — pull from ALL relevant sources in parallel:
               a) User personal data (profile, plan, logs, progress)
               b) Knowledge base (PDF chunks via FAISS vector search)
               c) Conversation memory (last N messages)
  3. REASON — build a rich prompt with all gathered context
  4. ANSWER — call Ollama, return a grounded, personalised response

Query types:
  personal   → primarily user data (e.g. "how is my progress?")
  knowledge  → primarily PDF knowledge base (e.g. "what is creatine?")
  product    → brand product catalog (e.g. "which whey protein is best?")
  action     → user wants something done (e.g. "update my meal plan")
  general    → both sources combined

Public functions:
  agent_chat(user_id, message, history, db) → AgentResponse
"""

from __future__ import annotations
import logging
from typing import Any, Dict, List, Optional
from dataclasses import dataclass

from app.services.ai_service import _chat
from app.services import rag_service

logger = logging.getLogger(__name__)


# ── Response dataclass ────────────────────────────────────────────────────────

@dataclass
class AgentResponse:
    answer:       str
    query_type:   str
    sources_used: List[str]
    rag_chunks:   int
    tokens_remaining: int


# ── Step 1: Query Router ──────────────────────────────────────────────────────

def _classify_query(message: str) -> str:
    """
    Fast keyword-based query classifier.
    Avoids spending a token on a separate LLM call for routing.

    Returns one of: personal | knowledge | product | action | general
    """
    msg = message.lower()

    # Action keywords — user wants to change something
    action_kw = [
        "update", "change", "modify", "regenerate", "create new plan",
        "give me a new", "make me a", "adjust my", "i can't eat",
        "remove", "replace", "add to my plan"
    ]
    if any(k in msg for k in action_kw):
        return "action"

    # Product keywords
    product_kw = [
        "protein powder", "supplement", "whey", "creatine supplement",
        "which product", "recommend a product", "brand", "buy",
        "musclblaze", "oziva", "healthkart"
    ]
    if any(k in msg for k in product_kw):
        return "product"

    # Personal data keywords
    personal_kw = [
        "my plan", "my diet", "my progress", "my weight", "i ate",
        "am i on track", "how am i doing", "my calories", "my logs",
        "what did i eat", "my goal", "my workout"
    ]
    if any(k in msg for k in personal_kw):
        return "personal"

    # Knowledge / science keywords
    knowledge_kw = [
        "what is", "how does", "explain", "difference between",
        "benefits of", "side effects", "recommended daily",
        "research", "studies", "science", "protein synthesis",
        "metabolism", "nutrients", "vitamins", "minerals",
        "carbohydrates", "fats", "macros", "micronutrients",
        "bmi", "tdee", "bmr", "calorie deficit", "glycemic"
    ]
    if any(k in msg for k in knowledge_kw):
        return "knowledge"

    return "general"


# ── Step 2: Gather Context ────────────────────────────────────────────────────

def _gather_user_context(user_id: str, db: Any) -> Dict[str, Any]:
    """Pull all personal data for this user from Supabase."""
    ctx: Dict[str, Any] = {}

    # Profile
    r = db.table("users").select("*").eq("id", user_id).execute()
    ctx["user"] = r.data[0] if r.data else {}

    # Latest meal plan
    r = (db.table("plans").select("diet_plan,workout_plan,created_at")
         .eq("user_id", user_id).order("created_at", desc=True).limit(1).execute())
    ctx["plan"] = r.data[0] if r.data else None

    # Last 7 nutrition logs
    r = (db.table("nutrition_logs")
         .select("meal_description,calories,protein,carbs,fat,created_at")
         .eq("user_id", user_id).order("created_at", desc=True).limit(7).execute())
    ctx["logs"] = r.data or []

    # Last 3 progress check-ins
    r = (db.table("progress_logs").select("weight,check_in_date,ai_feedback")
         .eq("user_id", user_id).order("check_in_date", desc=True).limit(3).execute())
    ctx["progress"] = r.data or []

    return ctx


def _gather_rag_context(query: str, top_k: int = 3) -> List[str]:
    """Search the knowledge base for relevant PDF chunks."""
    try:
        results = rag_service.search(query, top_k=top_k)
        return [f"[{r.source}]: {r.text}" for r in results if r.score > 0.25]
    except Exception as exc:
        logger.warning("RAG search failed: %s", exc)
        return []


def _gather_product_context(db: Any, query: str) -> List[dict]:
    """Fetch products relevant to the query from the catalog."""
    try:
        r = db.table("products").select("*").eq("active", True).execute()
        products = r.data or []
        # Simple keyword filter
        query_words = query.lower().split()
        relevant = [
            p for p in products
            if any(w in (p.get("name","") + p.get("description","") + p.get("category","")).lower()
                   for w in query_words)
        ]
        return relevant or products[:5]   # fallback to first 5 if no keyword match
    except Exception as exc:
        logger.warning("Product fetch failed: %s", exc)
        return []


# ── Step 3: Build Prompt ──────────────────────────────────────────────────────

def _build_prompt(
    query_type:   str,
    user_ctx:     Dict[str, Any],
    rag_chunks:   List[str],
    products:     List[dict],
    history:      List[dict],
    message:      str,
) -> tuple[str, str]:
    """
    Build system + user prompt with all gathered context.
    Returns (system_prompt, user_prompt).
    """
    user = user_ctx.get("user", {})

    # ── Profile section ───────────────────────────────────────────────────
    profile_str = f"""USER PROFILE:
Name: {user.get('name','User')} | Age: {user.get('age','?')} | Gender: {user.get('gender','?')}
Height: {user.get('height','?')} cm | Weight: {user.get('weight','?')} kg
Goal: {user.get('goal','general fitness')}
Diet: {user.get('diet_type','non-veg')} | Workout: {user.get('workout_type','home')}
Weekly budget: ${user.get('budget',50)} USD"""

    # ── Plan section ──────────────────────────────────────────────────────
    plan_str = ""
    if user_ctx.get("plan"):
        diet = user_ctx["plan"].get("diet_plan", {})
        day1 = diet.get("day_1", {})
        plan_str = f"""
CURRENT MEAL PLAN (day 1 sample):
Breakfast: {day1.get('breakfast','not set')}
Lunch: {day1.get('lunch','not set')}
Dinner: {day1.get('dinner','not set')}
Calories: {day1.get('total_calories','?')} kcal/day"""

    # ── Nutrition logs section ────────────────────────────────────────────
    logs_str = ""
    if user_ctx.get("logs"):
        lines = [
            f"- {l['meal_description']}: {l['calories']} kcal | "
            f"P:{l['protein']}g C:{l['carbs']}g F:{l['fat']}g"
            for l in user_ctx["logs"]
        ]
        logs_str = "\nRECENT MEALS:\n" + "\n".join(lines)

    # ── Progress section ──────────────────────────────────────────────────
    progress_str = ""
    if user_ctx.get("progress"):
        entries = [
            f"  {p['check_in_date']}: {p['weight']} kg"
            for p in user_ctx["progress"]
        ]
        progress_str = "\nPROGRESS HISTORY:\n" + "\n".join(entries)

    # ── RAG knowledge section ─────────────────────────────────────────────
    knowledge_str = ""
    if rag_chunks:
        knowledge_str = "\nKNOWLEDGE BASE (from nutrition documents):\n"
        for i, chunk in enumerate(rag_chunks, 1):
            knowledge_str += f"\n[{i}] {chunk[:400]}"

    # ── Products section ──────────────────────────────────────────────────
    products_str = ""
    if products:
        lines = [
            f"- {p['name']} by {p['brand_name']} "
            f"({p.get('category','')}) — ${p.get('price','?')}: {p.get('description','')[:80]}"
            for p in products[:5]
        ]
        products_str = "\nAVAILABLE PRODUCTS:\n" + "\n".join(lines)

    # ── Conversation history ──────────────────────────────────────────────
    history_str = ""
    if history:
        history_str = "\nCONVERSATION HISTORY:\n"
        for msg in history[-8:]:
            role = "User" if msg.get("role") == "user" else "Assistant"
            history_str += f"{role}: {msg.get('content','')}\n"

    # ── Query-type specific instructions ─────────────────────────────────
    instructions = {
        "personal": (
            "Focus on the user's personal data — their plan, logs, and progress. "
            "Give specific numbers and personalised advice."
        ),
        "knowledge": (
            "Answer based on the knowledge base documents provided. "
            "Cite the source in square brackets e.g. [ICMR Guidelines]. "
            "If the knowledge base doesn't cover this, say so honestly."
        ),
        "product": (
            "Recommend products from the catalog that match the user's diet type and goal. "
            "Always mention the price and brand. "
            "Personalise the recommendation to their budget."
        ),
        "action": (
            "The user wants to change something. Acknowledge what they want to change, "
            "confirm it makes sense for their goal, and guide them on how to update it."
        ),
        "general": (
            "Combine the user's personal context with knowledge base information. "
            "Be specific and personalised."
        ),
    }
    instruction = instructions.get(query_type, instructions["general"])

    system_prompt = f"""You are BudgetFit AI — an advanced personalised nutrition and fitness coach.
You have access to the user's complete profile, meal plan, nutrition logs, progress data, a nutrition knowledge base from scientific documents, and a product catalog.

{profile_str}
{plan_str}
{logs_str}
{progress_str}
{knowledge_str}
{products_str}

INSTRUCTIONS:
{instruction}

RULES:
- Always personalise your answer using the user's actual data
- Keep answers concise — 4 to 6 sentences maximum
- If citing knowledge base, mention the source
- If recommending products, respect their diet type: {user.get('diet_type','non-veg')}
- Never give medical diagnoses — suggest a doctor for health issues
- Respond in plain conversational text, no markdown formatting"""

    user_prompt = f"{history_str}\nUser question: {message}"

    return system_prompt, user_prompt


# ── Main Agent Function ───────────────────────────────────────────────────────

def agent_chat(
    user_id:          str,
    message:          str,
    history:          List[dict],
    db:               Any,
    tokens_remaining: int,
) -> AgentResponse:
    """
    Full Level 3 RAG agent pipeline.

    1. Classify query type
    2. Gather user data from Supabase
    3. Search knowledge base (PDFs)
    4. Fetch relevant products if needed
    5. Build rich prompt
    6. Call Ollama
    7. Return structured response
    """
    sources_used = []

    # ── Step 1: Route ─────────────────────────────────────────────────────
    query_type = _classify_query(message)
    logger.info("Query type: %s | message: %s...", query_type, message[:50])

    # ── Step 2: Gather user data ──────────────────────────────────────────
    user_ctx = _gather_user_context(user_id, db)
    if user_ctx.get("user"):
        sources_used.append("user_profile")
    if user_ctx.get("plan"):
        sources_used.append("meal_plan")
    if user_ctx.get("logs"):
        sources_used.append(f"nutrition_logs({len(user_ctx['logs'])})")
    if user_ctx.get("progress"):
        sources_used.append("progress_history")

    # ── Step 3: Search knowledge base ────────────────────────────────────
    rag_chunks: List[str] = []
    if query_type in ("knowledge", "general", "product"):
        rag_chunks = _gather_rag_context(message, top_k=3)
        if rag_chunks:
            sources_used.append(f"knowledge_base({len(rag_chunks)} chunks)")

    # ── Step 4: Fetch products ────────────────────────────────────────────
    products: List[dict] = []
    if query_type in ("product", "general"):
        products = _gather_product_context(db, message)
        if products:
            sources_used.append(f"product_catalog({len(products)} items)")

    # ── Step 5: Build prompt ──────────────────────────────────────────────
    system_prompt, user_prompt = _build_prompt(
        query_type=query_type,
        user_ctx=user_ctx,
        rag_chunks=rag_chunks,
        products=products,
        history=history,
        message=message,
    )

    # ── Step 6: Call Ollama ───────────────────────────────────────────────
    answer = _chat(system_prompt, user_prompt, timeout=90)

    return AgentResponse(
        answer=answer,
        query_type=query_type,
        sources_used=sources_used,
        rag_chunks=len(rag_chunks),
        tokens_remaining=tokens_remaining,
    )