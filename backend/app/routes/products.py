"""
products.py
───────────
Brand product catalog — nutrition brands add their products here.
The AI recommends these products inside meal plans.

  POST /products              – add a product (brand admin)
  GET  /products              – list all active products
  GET  /products/{product_id} – get a single product
  GET  /products/brand/{brand_name} – all products by brand
"""

from __future__ import annotations
from uuid import UUID
from typing import List
from fastapi import APIRouter, HTTPException
from app.database import get_db
from app.schemas.product_schema import ProductCreate, ProductResponse

router = APIRouter(prefix="/products", tags=["Products"])


@router.post("", response_model=ProductResponse, status_code=201,
             summary="Add a product to the catalog")
def create_product(payload: ProductCreate):
    db = get_db()
    result = db.table("products").insert({
        "brand_name":  payload.brand_name,
        "name":        payload.name,
        "category":    payload.category,
        "price":       payload.price,
        "description": payload.description,
        "image_url":   payload.image_url,
    }).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to add product.")
    return ProductResponse(**result.data[0])


@router.get("", response_model=List[ProductResponse], summary="List all active products")
def list_products():
    db = get_db()
    result = db.table("products").select("*").eq("active", True).order("brand_name").execute()
    return [ProductResponse(**row) for row in result.data]


@router.get("/brand/{brand_name}", response_model=List[ProductResponse],
            summary="List all products by brand")
def list_brand_products(brand_name: str):
    db = get_db()
    result = (
        db.table("products").select("*")
        .eq("brand_name", brand_name).eq("active", True).execute()
    )
    return [ProductResponse(**row) for row in result.data]


@router.get("/{product_id}", response_model=ProductResponse, summary="Get a product")
def get_product(product_id: UUID):
    db = get_db()
    result = db.table("products").select("*").eq("id", str(product_id)).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Product not found.")
    return ProductResponse(**result.data)