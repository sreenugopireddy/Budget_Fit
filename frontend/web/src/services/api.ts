const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8001';

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const token = localStorage.getItem('access_token');

  const config: RequestInit = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  };

  if (options.body) {
    config.body = JSON.stringify(options.body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// Auth
export const auth = {
  register: (email: string, password: string, name: string) =>
    request<{ access_token: string; user_id: string }>('/auth/register', {
      method: 'POST',
      body: { email, password, name },
    }),

  login: (email: string, password: string) =>
    request<{ access_token: string; user_id: string }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
};

// Users
export const users = {
  getProfile: (userId: string) =>
    request<User>('/users/' + userId),

  createProfile: (userId: string, data: UserProfile) =>
    request<User>('/users/create', {
      method: 'POST',
      body: { ...data, user_id: userId },
    }),

  getSubscription: (userId: string) =>
    request<Subscription>('/users/' + userId + '/subscription'),

  chat: (userId: string, message: string, history: ChatMessage[] = []) =>
    request<ChatResponse>('/users/chat/' + userId, {
      method: 'POST',
      body: { message, history },
    }),
};

// Plans
export const plans = {
  generateWorkout: (userId: string) =>
    request<PlanGenerateResponse>('/plans/generate/workout/' + userId, { method: 'POST' }),

  generateFull: (userId: string) =>
    request<PlanGenerateResponse>('/plans/generate/full/' + userId, { method: 'POST' }),

  getLatest: (userId: string) =>
    request<Plan>('/plans/' + userId + '/latest'),

  getHistory: (userId: string, limit = 10) =>
    request<Plan[]>('/plans/' + userId + '/history?limit=' + limit),

  getRecipe: (userId: string, mealName: string, dietType = 'non-veg', budget = 5, servings = 2) =>
    request<{ message: string; recipe: Recipe }>('/plans/recipe', {
      method: 'POST',
      body: { user_id: userId, meal_name: mealName, diet_type: dietType, budget_per_serving: budget, servings },
    }),
};

// Nutrition
export const nutrition = {
  analyze: (userId: string, mealDescription: string) =>
    request<NutritionAnalyzeResponse>('/nutrition/analyze', {
      method: 'POST',
      body: { user_id: userId, meal_description: mealDescription },
    }),

  getLogs: (userId: string, limit = 20) =>
    request<NutritionLog[]>('/nutrition/' + userId + '/logs?limit=' + limit),

  getDailySummary: (userId: string) =>
    request<DailySummary>('/nutrition/' + userId + '/summary'),
};

// Progress
export const progress = {
  checkin: (userId: string, currentWeight: number, notes?: string) =>
    request<ProgressCheckInResponse>('/progress/checkin', {
      method: 'POST',
      body: { user_id: userId, current_weight: currentWeight, notes },
    }),

  getHistory: (userId: string) =>
    request<ProgressHistory>('/progress/' + userId + '/history'),

  getLatest: (userId: string) =>
    request<ProgressLog>('/progress/' + userId + '/latest'),

  getDue: (userId: string) =>
    request<{ due: boolean; message: string }>('/progress/' + userId + '/due'),
};

// Community
export const community = {
  getFeed: (limit = 20, offset = 0) =>
    request<{ posts: Post[]; count: number }>('/community/posts?limit=' + limit + '&offset=' + offset),

  createPost: (userId: string, content: string, imageUrl?: string, weightTag?: number, productIds: string[] = []) =>
    request<{ message: string; post: Post }>('/community/posts', {
      method: 'POST',
      body: { user_id: userId, content, image_url: imageUrl, weight_tag: weightTag, product_ids: productIds },
    }),

  likePost: (postId: string, userId: string) =>
    request<{ message: string }>('/community/posts/' + postId + '/like', {
      method: 'POST',
      body: { user_id: userId },
    }),

  unlikePost: (postId: string, _userId: string) =>
    request<{ message: string }>('/community/posts/' + postId + '/like', { method: 'DELETE' }),

  getComments: (postId: string) =>
    request<Comment[]>('/community/posts/' + postId + '/comments'),
};

// Types
export interface User {
  id: string;
  email: string;
  name: string;
  age?: number;
  height?: number;
  weight?: number;
  gender?: string;
  goal?: string;
  diet_type?: string;
  workout_type?: string;
  budget?: number;
  tokens?: number;
  created_at?: string;
}

export interface UserProfile {
  age?: number;
  height?: number;
  weight?: number;
  gender?: string;
  goal?: string;
  diet_type?: string;
  workout_type?: string;
  budget?: number;
}

export interface Subscription {
  active: boolean;
  plan: string;
  days_remaining: number;
  features: string[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  response: string;
  query_type: string;
  sources_used: string[];
  rag_chunks_found: number;
}

// Products
export const products = {
  getAll: () =>
    request<Product[]>('/products'),

  getById: (productId: string) =>
    request<Product>('/products/' + productId),

  getByBrand: (brandName: string) =>
    request<Product[]>('/products/brand/' + brandName),
};

export interface Plan {
  id: string;
  user_id: string;
  diet_plan: Record<string, unknown>;
  workout_plan: Record<string, unknown>;
  created_at: string;
}

export interface PlanGenerateResponse {
  message: string;
  tokens_remaining: number;
  plan: Plan;
}

export interface Recipe {
  name: string;
  ingredients: string[];
  instructions: string[];
  macros: { calories: number; protein: number; carbs: number; fat: number };
}

export interface NutritionAnalyzeResponse {
  message: string;
  tokens_remaining: number;
  nutrition: NutritionResult;
  log_id: string;
}

export interface NutritionResult {
  meal_description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface NutritionLog {
  id: string;
  user_id: string;
  meal_description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  created_at: string;
}

export interface DailySummary {
  user_id: string;
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  entries: number;
}

export interface ProgressCheckInResponse {
  message: string;
  tokens_remaining: number;
  log: ProgressLog;
  ai_analysis: Record<string, unknown>;
}

export interface ProgressLog {
  id: string;
  user_id: string;
  weight: number;
  check_in_date: string;
  ai_feedback?: string;
  notes?: string;
}

export interface ProgressHistory {
  user_id: string;
  total_checkins: number;
  logs: ProgressLog[];
}

export interface Post {
  id: string;
  user_id: string;
  content: string;
  image_url?: string;
  weight_tag?: number;
  likes: number;
  created_at: string;
  tagged_products?: Product[];
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  brand_name?: string;
  image_url?: string;
  price?: number;
}
