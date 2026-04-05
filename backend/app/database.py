"""
database.py
───────────
Cached Supabase client singleton.

Run this SQL once in your Supabase SQL Editor:
──────────────────────────────────────────────

create extension if not exists "pgcrypto";

-- Users
create table if not exists users (
    id           uuid primary key default gen_random_uuid(),
    auth_id      text unique,
    email        text unique not null,
    name         text not null,
    age          int,
    height       numeric,
    weight       numeric,
    gender       text,
    goal         text,
    diet_type    text,
    workout_type text,
    budget       numeric,
    tokens       int default 20,
    created_at   timestamptz default now()
);

-- Plans
create table if not exists plans (
    id           uuid primary key default gen_random_uuid(),
    user_id      uuid references users(id) on delete cascade,
    diet_plan    jsonb,
    workout_plan jsonb,
    created_at   timestamptz default now()
);

-- Nutrition logs
create table if not exists nutrition_logs (
    id               uuid primary key default gen_random_uuid(),
    user_id          uuid references users(id) on delete cascade,
    meal_description text not null,
    calories         numeric,
    protein          numeric,
    carbs            numeric,
    fat              numeric,
    created_at       timestamptz default now()
);

-- Token usage audit
create table if not exists token_usage (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid references users(id) on delete cascade,
    tokens_used int not null,
    action      text not null,
    created_at  timestamptz default now()
);

-- Progress logs
create table if not exists progress_logs (
    id             uuid primary key default gen_random_uuid(),
    user_id        uuid references users(id) on delete cascade,
    weight         numeric not null,
    check_in_date  date default current_date,
    ai_feedback    text,
    notes          text,
    created_at     timestamptz default now()
);

-- Products (brand catalog)
create table if not exists products (
    id          uuid primary key default gen_random_uuid(),
    brand_name  text not null,
    name        text not null,
    category    text,
    price       numeric,
    description text,
    image_url   text,
    active      boolean default true,
    created_at  timestamptz default now()
);

-- Community posts
create table if not exists posts (
    id         uuid primary key default gen_random_uuid(),
    user_id    uuid references users(id) on delete cascade,
    content    text not null,
    image_url  text,
    weight_tag numeric,
    likes      int default 0,
    created_at timestamptz default now()
);

-- Post product tags
create table if not exists post_products (
    id         uuid primary key default gen_random_uuid(),
    post_id    uuid references posts(id) on delete cascade,
    product_id uuid references products(id) on delete cascade,
    created_at timestamptz default now()
);

-- Post likes
create table if not exists post_likes (
    id         uuid primary key default gen_random_uuid(),
    post_id    uuid references posts(id) on delete cascade,
    user_id    uuid references users(id) on delete cascade,
    created_at timestamptz default now(),
    unique(post_id, user_id)
);

-- Post comments
create table if not exists post_comments (
    id         uuid primary key default gen_random_uuid(),
    post_id    uuid references posts(id) on delete cascade,
    user_id    uuid references users(id) on delete cascade,
    content    text not null,
    created_at timestamptz default now()
);
"""

from functools import lru_cache
from supabase import create_client, Client
from app.config import settings


@lru_cache(maxsize=1)
def get_db() -> Client:
    return create_client(settings.supabase_url, settings.supabase_key)