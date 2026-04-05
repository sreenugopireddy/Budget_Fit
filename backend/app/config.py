
"""
config.py
─────────
All settings loaded from .env via pydantic-settings.
Ollama is the AI backend (free, local, private).
Includes RAG configuration (FAISS + embeddings).
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # ── Supabase ─────────────────────────────────────────────
    supabase_url: str
    supabase_key: str
    supabase_jwt_secret: str

    # ── Ollama (LLM) ─────────────────────────────────────────
    ollama_base_url: str = "http://localhost:11434"
    ollama_model:    str = "deepseek-r1:1.5b"

    # ── App ──────────────────────────────────────────────────
    app_env:        str  = "development"
    app_debug:      bool = True
    initial_tokens: int  = 20

    # ── RAG / FAISS (🔥 REQUIRED FIX) ────────────────────────
    faiss_index_path: str = "data/faiss_index"

    embedding_model: str = "all-MiniLM-L6-v2"
    chunk_size:      int = 400
    chunk_overlap:   int = 80
    top_k_chunks:    int = 3

    # ── Env Config ───────────────────────────────────────────
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )


settings = Settings()
