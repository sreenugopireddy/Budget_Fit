"""
community.py
────────────
Social community feed — users share results, tag products, inspire each other.
This is the key differentiator for the SaaS pitch to nutrition brands.

  POST /community/posts              – create a post
  GET  /community/posts              – get feed (newest first)
  POST /community/posts/{post_id}/like     – like a post
  DELETE /community/posts/{post_id}/like   – unlike a post
  POST /community/posts/{post_id}/comments – add a comment
  GET  /community/posts/{post_id}/comments – get comments
  GET  /community/products/{product_id}/posts – posts tagging a product (brand analytics)
"""

from __future__ import annotations
from uuid import UUID
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from app.database import get_db
from app.schemas.community_schema import (
    PostCreate, PostResponse,
    CommentCreate, CommentResponse,
)
from app.services.ai_service import generate_post_insight

router = APIRouter(prefix="/community", tags=["Community Feed"])


# ── Create post ───────────────────────────────────────────────────────────────

@router.post("/posts", status_code=201, summary="Share a progress post")
def create_post(payload: PostCreate):
    db  = get_db()
    uid = str(payload.user_id)

    # Verify user exists
    if not db.table("users").select("id").eq("id", uid).execute().data:
        raise HTTPException(status_code=404, detail="User not found.")

    # Insert post
    post_result = db.table("posts").insert({
        "user_id":   uid,
        "content":   payload.content,
        "image_url": payload.image_url,
        "weight_tag": payload.weight_tag,
    }).execute()

    if not post_result.data:
        raise HTTPException(status_code=500, detail="Failed to create post.")

    post_id = post_result.data[0]["id"]

    # Tag products
    for product_id in payload.product_ids:
        db.table("post_products").insert({
            "post_id":    post_id,
            "product_id": str(product_id),
        }).execute()

    # Fetch tagged product names for AI insight
    product_names: List[str] = []
    if payload.product_ids:
        p_result = db.table("products").select("name").in_(
            "id", [str(p) for p in payload.product_ids]
        ).execute()
        product_names = [p["name"] for p in (p_result.data or [])]

    # Generate AI encouragement comment
    ai_comment = generate_post_insight(payload.content, product_names)

    return {
        "message":    "Post shared successfully!",
        "post":       PostResponse(**post_result.data[0]),
        "ai_comment": ai_comment,
    }


# ── Get feed ──────────────────────────────────────────────────────────────────

@router.get("/posts", summary="Get community feed")
def get_feed(limit: int = 20, offset: int = 0):
    db = get_db()
    result = (
        db.table("posts").select("*")
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    posts = result.data or []

    # Enrich each post with tagged products
    enriched = []
    for post in posts:
        tags = db.table("post_products").select("product_id").eq("post_id", post["id"]).execute().data or []
        product_ids = [t["product_id"] for t in tags]
        products = []
        if product_ids:
            p = db.table("products").select("id,name,brand_name,image_url").in_("id", product_ids).execute().data or []
            products = p
        enriched.append({**post, "tagged_products": products})

    return {"posts": enriched, "count": len(enriched)}


# ── Like / unlike ─────────────────────────────────────────────────────────────

@router.post("/posts/{post_id}/like", status_code=201, summary="Like a post")
def like_post(post_id: UUID, user_id: UUID):
    db = get_db()
    existing = (
        db.table("post_likes").select("id")
        .eq("post_id", str(post_id)).eq("user_id", str(user_id)).execute()
    )
    if existing.data:
        raise HTTPException(status_code=409, detail="Already liked.")

    db.table("post_likes").insert({"post_id": str(post_id), "user_id": str(user_id)}).execute()

    # Increment likes count
    post = db.table("posts").select("likes").eq("id", str(post_id)).single().execute()
    if post.data:
        db.table("posts").update({"likes": post.data["likes"] + 1}).eq("id", str(post_id)).execute()

    return {"message": "Post liked!"}


@router.delete("/posts/{post_id}/like", summary="Unlike a post")
def unlike_post(post_id: UUID, user_id: UUID):
    db = get_db()
    db.table("post_likes").delete().eq("post_id", str(post_id)).eq("user_id", str(user_id)).execute()

    post = db.table("posts").select("likes").eq("id", str(post_id)).single().execute()
    if post.data:
        new_likes = max(0, post.data["likes"] - 1)
        db.table("posts").update({"likes": new_likes}).eq("id", str(post_id)).execute()

    return {"message": "Post unliked."}


# ── Comments ──────────────────────────────────────────────────────────────────

@router.post("/posts/{post_id}/comments", response_model=CommentResponse,
             status_code=201, summary="Add a comment")
def add_comment(post_id: UUID, payload: CommentCreate):
    db = get_db()
    result = db.table("post_comments").insert({
        "post_id": str(post_id),
        "user_id": str(payload.user_id),
        "content": payload.content,
    }).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to add comment.")
    return CommentResponse(**result.data[0])


@router.get("/posts/{post_id}/comments", response_model=List[CommentResponse],
            summary="Get comments on a post")
def get_comments(post_id: UUID):
    db = get_db()
    result = (
        db.table("post_comments").select("*")
        .eq("post_id", str(post_id))
        .order("created_at", desc=False).execute()
    )
    return [CommentResponse(**row) for row in result.data]


# ── Brand analytics — posts tagging a specific product ───────────────────────

@router.get("/products/{product_id}/posts",
            summary="All posts tagging this product (brand analytics)")
def get_product_posts(product_id: UUID, limit: int = 50):
    db = get_db()

    # Get post IDs that tagged this product
    tags = (
        db.table("post_products").select("post_id")
        .eq("product_id", str(product_id)).execute()
    ).data or []

    if not tags:
        return {"product_id": str(product_id), "total_posts": 0, "posts": []}

    post_ids = [t["post_id"] for t in tags]
    posts = (
        db.table("posts").select("*")
        .in_("id", post_ids)
        .order("created_at", desc=True)
        .limit(limit).execute()
    ).data or []

    return {
        "product_id":  str(product_id),
        "total_posts": len(posts),
        "posts":       posts,
    }