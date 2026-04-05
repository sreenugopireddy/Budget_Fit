"""
knowledge.py
────────────
Knowledge base management endpoints.

  POST /knowledge/ingest/pdf    – upload and ingest a PDF into FAISS
  POST /knowledge/ingest/text   – ingest raw text directly
  GET  /knowledge/stats         – index statistics
  POST /knowledge/search        – test semantic search
  DELETE /knowledge/clear       – clear the entire index (admin)
"""

from __future__ import annotations
import os
import logging
import tempfile
from typing import Optional

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel

from app.services import rag_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/knowledge", tags=["Knowledge Base (RAG)"])


# ── Ingest PDF ────────────────────────────────────────────────────────────────

@router.post("/ingest/pdf", summary="Upload and ingest a PDF into the knowledge base")
async def ingest_pdf(
    file: UploadFile = File(..., description="PDF file to ingest"),
    source_name: Optional[str] = Form(None, description="Label for this document"),
):
    """
    Upload a PDF file — it gets chunked, embedded, and stored in FAISS.

    Good PDFs to upload:
    - ICMR Dietary Guidelines for Indians (free download)
    - WHO Nutrition Guidelines
    - Your brand's product catalog
    - Sports nutrition research papers
    - Any nutrition or fitness PDF
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    source = source_name or file.filename.replace(".pdf", "")

    # Save to temp file then ingest
    content = await file.read()
    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        tmp.write(content)
        tmp_path = tmp.name

    try:
        chunks_added = rag_service.ingest_pdf(tmp_path, source)
    finally:
        os.unlink(tmp_path)

    return {
        "message":      f"PDF '{file.filename}' ingested successfully.",
        "source":       source,
        "chunks_added": chunks_added,
        "file_size_kb": round(len(content) / 1024, 1),
    }


# ── Ingest raw text ───────────────────────────────────────────────────────────

class TextIngestRequest(BaseModel):
    text:        str
    source_name: str


@router.post("/ingest/text", summary="Ingest raw text into the knowledge base")
def ingest_text(payload: TextIngestRequest):
    """
    Add any text directly to the knowledge base without a PDF.
    Useful for adding product descriptions, nutrition facts, custom content.
    """
    if len(payload.text.strip()) < 50:
        raise HTTPException(status_code=400, detail="Text too short — minimum 50 characters.")

    chunks_added = rag_service.ingest_text(payload.text, payload.source_name)

    return {
        "message":      f"Text from '{payload.source_name}' ingested.",
        "source":       payload.source_name,
        "chunks_added": chunks_added,
    }


# ── Index stats ───────────────────────────────────────────────────────────────

@router.get("/stats", summary="Knowledge base statistics")
def get_stats():
    """Show how many chunks are stored and from which sources."""
    return rag_service.get_index_stats()


# ── Test search ───────────────────────────────────────────────────────────────

class SearchRequest(BaseModel):
    query: str
    top_k: int = 3


@router.post("/search", summary="Test semantic search on the knowledge base")
def test_search(payload: SearchRequest):
    """
    Test semantic search directly. Use this to verify your PDFs were ingested
    correctly before relying on the AI chat.
    """
    results = rag_service.search(payload.query, top_k=payload.top_k)

    if not results:
        return {
            "query":   payload.query,
            "results": [],
            "message": "No results found. Have you ingested any PDFs yet?",
        }

    return {
        "query":   payload.query,
        "results": [
            {
                "rank":     i + 1,
                "source":   r.source,
                "score":    round(r.score, 4),
                "text":     r.text[:300] + "..." if len(r.text) > 300 else r.text,
            }
            for i, r in enumerate(results)
        ],
    }


# ── Clear index ───────────────────────────────────────────────────────────────

@router.delete("/clear", summary="Clear the entire knowledge base (admin only)")
def clear_knowledge_base():
    """Delete all ingested PDF chunks. This cannot be undone."""
    rag_service.clear_index()
    return {"message": "Knowledge base cleared. All chunks deleted."}