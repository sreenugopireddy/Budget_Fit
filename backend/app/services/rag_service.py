"""
rag_service.py
──────────────
Level 2 + 3 RAG knowledge base.

What this does:
  1. Reads PDFs using PyMuPDF
  2. Splits text into overlapping chunks
  3. Embeds chunks using sentence-transformers (runs locally, free)
  4. Stores vectors in a FAISS index on disk
  5. At query time — embeds the question and searches top-K chunks
  6. Returns relevant text to inject into the AI prompt

All runs locally — zero API cost, zero data sent outside your machine.

Public functions:
  ingest_pdf(pdf_path, source_name)  → int  (number of chunks stored)
  ingest_text(text, source_name)     → int  (ingest raw text directly)
  search(query, top_k)               → List[SearchResult]
  get_index_stats()                  → dict
  clear_index()                      → None
"""

from __future__ import annotations
import os
import json
import logging
import pickle
from pathlib import Path
from typing import Any, List, Optional
from dataclasses import dataclass, asdict

import numpy as np

logger = logging.getLogger(__name__)

# ── Lazy imports (heavy libraries — only loaded when needed) ──────────────────

_embedder       = None
_faiss          = None
_faiss_index    = None
_chunk_metadata: List[dict] = []   # parallel list to FAISS vectors


@dataclass
class SearchResult:
    text:        str
    source:      str
    chunk_id:    int
    score:       float


def _get_embedder():
    """Lazy-load the sentence transformer model."""
    global _embedder
    if _embedder is None:
        from sentence_transformers import SentenceTransformer
        from app.config import settings
        logger.info("Loading embedding model: %s", settings.embedding_model)
        _embedder = SentenceTransformer(settings.embedding_model)
        logger.info("Embedding model loaded.")
    return _embedder


def _get_faiss():
    """Lazy-load FAISS."""
    global _faiss
    if _faiss is None:
        import faiss as f
        _faiss = f
    return _faiss


def _index_path() -> Path:
    from app.config import settings
    return Path(settings.faiss_index_path)


def _meta_path() -> Path:
    return _index_path().with_suffix(".meta.pkl")


def _load_index():
    """Load existing FAISS index + metadata from disk."""
    global _faiss_index, _chunk_metadata
    idx_file  = _index_path().with_suffix(".index")
    meta_file = _meta_path()

    if idx_file.exists() and meta_file.exists():
        faiss = _get_faiss()
        _faiss_index    = faiss.read_index(str(idx_file))
        with open(meta_file, "rb") as f:
            _chunk_metadata = pickle.load(f)
        logger.info("FAISS index loaded: %d chunks", len(_chunk_metadata))
    else:
        _faiss_index    = None
        _chunk_metadata = []


def _save_index():
    """Persist FAISS index + metadata to disk."""
    faiss     = _get_faiss()
    idx_file  = _index_path().with_suffix(".index")
    meta_file = _meta_path()

    idx_file.parent.mkdir(parents=True, exist_ok=True)
    faiss.write_index(_faiss_index, str(idx_file))
    with open(meta_file, "wb") as f:
        pickle.dump(_chunk_metadata, f)
    logger.info("FAISS index saved: %d chunks", len(_chunk_metadata))


# ── Text chunking ─────────────────────────────────────────────────────────────

def _chunk_text(text: str, chunk_size: int = 400, overlap: int = 80) -> List[str]:
    """
    Split text into overlapping word-based chunks.
    Overlap ensures context isn't lost at chunk boundaries.
    """
    words  = text.split()
    chunks = []
    start  = 0
    while start < len(words):
        end = min(start + chunk_size, len(words))
        chunks.append(" ".join(words[start:end]))
        start += chunk_size - overlap
    return [c for c in chunks if len(c.strip()) > 50]  # skip tiny chunks


# ── PDF ingestion ─────────────────────────────────────────────────────────────

def ingest_pdf(pdf_path: str, source_name: Optional[str] = None) -> int:
    """
    Read a PDF, chunk it, embed it, add to FAISS index.
    Returns the number of chunks added.

    Args:
        pdf_path:    Full path to the PDF file
        source_name: Label shown in search results (defaults to filename)
    """
    import fitz   # PyMuPDF

    pdf_path_obj = Path(pdf_path)
    if not pdf_path_obj.exists():
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    source = source_name or pdf_path_obj.stem
    logger.info("Ingesting PDF: %s", pdf_path_obj.name)

    # Extract text page by page
    doc   = fitz.open(str(pdf_path_obj))
    pages = []
    for page in doc:
        text = page.get_text("text").strip()
        if text:
            pages.append(text)
    doc.close()

    full_text = "\n\n".join(pages)
    return ingest_text(full_text, source)


def ingest_text(text: str, source_name: str) -> int:
    """
    Chunk, embed, and store raw text in the FAISS index.
    Use this to add any knowledge — not just PDFs.
    """
    global _faiss_index, _chunk_metadata
    from app.config import settings

    if not text.strip():
        return 0

    # Load existing index first
    if _faiss_index is None:
        _load_index()

    embedder = _get_embedder()
    faiss    = _get_faiss()

    chunks = _chunk_text(text, settings.chunk_size, settings.chunk_overlap)
    logger.info("Chunked '%s' into %d chunks", source_name, len(chunks))

    # Embed all chunks at once (batch is faster)
    vectors = embedder.encode(chunks, show_progress_bar=True, convert_to_numpy=True)
    vectors = vectors.astype("float32")
    faiss.normalize_L2(vectors)

    dim = vectors.shape[1]

    # Create index if first time
    if _faiss_index is None:
        _faiss_index = faiss.IndexFlatIP(dim)   # inner product = cosine after L2 norm

    _faiss_index.add(vectors)

    # Store metadata parallel to vectors
    start_id = len(_chunk_metadata)
    for i, chunk in enumerate(chunks):
        _chunk_metadata.append({
            "chunk_id": start_id + i,
            "source":   source_name,
            "text":     chunk,
        })

    _save_index()
    logger.info("Added %d chunks from '%s'", len(chunks), source_name)
    return len(chunks)


# ── Semantic search ───────────────────────────────────────────────────────────

def search(query: str, top_k: Optional[int] = None) -> List[SearchResult]:
    """
    Find the most relevant chunks for a query.

    Args:
        query: User's question in natural language
        top_k: Number of results to return (default from config)

    Returns:
        List of SearchResult sorted by relevance (highest first)
    """
    global _faiss_index, _chunk_metadata
    from app.config import settings

    k = top_k or settings.top_k_chunks

    # Load index if not in memory
    if _faiss_index is None:
        _load_index()

    if _faiss_index is None or _faiss_index.ntotal == 0:
        logger.warning("FAISS index empty — no PDFs ingested yet")
        return []

    embedder = _get_embedder()
    faiss    = _get_faiss()

    # Embed the query
    q_vec = embedder.encode([query], convert_to_numpy=True).astype("float32")
    faiss.normalize_L2(q_vec)

    # Search
    actual_k = min(k, _faiss_index.ntotal)
    scores, indices = _faiss_index.search(q_vec, actual_k)

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx == -1:
            continue
        meta = _chunk_metadata[idx]
        results.append(SearchResult(
            text=meta["text"],
            source=meta["source"],
            chunk_id=meta["chunk_id"],
            score=float(score),
        ))

    return results


# ── Index management ──────────────────────────────────────────────────────────

def get_index_stats() -> dict:
    """Return current index statistics."""
    global _faiss_index, _chunk_metadata

    if _faiss_index is None:
        _load_index()

    sources: dict = {}
    for meta in _chunk_metadata:
        src = meta["source"]
        sources[src] = sources.get(src, 0) + 1

    return {
        "total_chunks":   len(_chunk_metadata),
        "index_size":     _faiss_index.ntotal if _faiss_index else 0,
        "sources":        sources,
        "index_on_disk":  _index_path().with_suffix(".index").exists(),
    }


def clear_index() -> None:
    """Delete the FAISS index and all metadata. Use with caution."""
    global _faiss_index, _chunk_metadata
    _faiss_index    = None
    _chunk_metadata = []

    for suffix in [".index", ".meta.pkl"]:
        p = _index_path().with_suffix(suffix)
        if p.exists():
            p.unlink()
    logger.info("FAISS index cleared.")