import { LoginResponse } from '@/types/api';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

// ─────────────────────────────────────────────────────────────────────────────
// Token helpers (localStorage — SSR-safe guards included)
// ─────────────────────────────────────────────────────────────────────────────

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('freshflow_token');
}

export function setToken(token: string) {
  localStorage.setItem('freshflow_token', token);
}

export function clearToken() {
  localStorage.removeItem('freshflow_token');
  localStorage.removeItem('freshflow_user');
}

export function getStoredUser(): LoginResponse | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('freshflow_user');
  return raw ? JSON.parse(raw) : null;
}

export function storeUser(user: LoginResponse) {
  localStorage.setItem('freshflow_user', JSON.stringify(user));
}

// ─────────────────────────────────────────────────────────────────────────────
// Core fetch wrapper — injects Bearer token, normalises errors
// ─────────────────────────────────────────────────────────────────────────────

interface ApiOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    let message = text;
    try {
      const json = JSON.parse(text);
      message = json.message ?? json.title ?? text;
    } catch {}
    throw new ApiError(res.status, message);
  }

  // 204 No Content
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Query string helper — strips undefined/null so they never reach the API
// ─────────────────────────────────────────────────────────────────────────────
function buildQs(params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return '';
  const filtered = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  ) as Record<string, string>;
  return new URLSearchParams(filtered).toString();
}

// ─────────────────────────────────────────────────────────────────────────────
// Typed API helpers
// ─────────────────────────────────────────────────────────────────────────────

export const api = {
  // Auth
  login: (email: string, password: string) =>
    apiFetch<LoginResponse>('/api/auth/login', { method: 'POST', body: { email, password } }),

  me: () => apiFetch<LoginResponse>('/api/auth/me'),

  // Admin User Management
  getUsers: () => apiFetch<import('@/types/api').UserDto[]>('/api/users'),
  
  toggleUserStatus: (id: string, activate: boolean) => 
    apiFetch<void>(`/api/users/${id}/${activate ? 'activate' : 'deactivate'}`, { method: 'PATCH' }),

  registerUser: (data: any) => 
    apiFetch<{ userId: string; email: string }>('/api/auth/register', { method: 'POST', body: data }),

  getProducts: () => apiFetch<Array<{ productId: string, name: string, category: string, unit: string }>>('/api/products'),
  getSuppliers: () => apiFetch<Array<{ supplierId: string, name: string, contactName: string }>>('/api/suppliers'),

  // Catalog
  getCatalog: (params?: { category?: string; search?: string }) => {
    const qs = buildQs(params);
    return apiFetch<import('@/types/api').CatalogResponse>(`/api/catalog${qs ? `?${qs}` : ''}`);
  },

  getCategories: () => apiFetch<string[]>('/api/catalog/categories'),

  // Batches
  getBatches: (params?: { status?: string; page?: number; pageSize?: number }) => {
    const qs = buildQs(params);
    return apiFetch<import('@/types/api').PaginatedResponse<import('@/types/api').BatchDto>>(
      `/api/batches${qs ? `?${qs}` : ''}`
    );
  },

  createBatch: (data: {
    productId: string; supplierId: string; harvestOrPackDate: string;
    shelfLifeDays: number; storageTempMin: number; storageTempMax: number; quantity: number;
  }) => apiFetch<{ batchId: string; batchNumber: string }>('/api/batches', { method: 'POST', body: data }),

  // Temperature Logs
  logTemperature: (data: {
    batchId: string; storageLocationId: string; temperature: number; notes?: string;
  }) => apiFetch<{ logId: string; isOutOfRange: boolean; alert?: string }>(
    '/api/temperaturelogs', { method: 'POST', body: data }
  ),

  // Orders
  placeOrder: (data: import('@/types/api').CreateOrderRequest) =>
    apiFetch<{ orderId: string; orderNumber: string; totalAmount: number; status: string }>(
      '/api/orders', { method: 'POST', body: data }
    ),

  getOrders: (params?: { status?: string; page?: number }) => {
    const qs = buildQs(params);
    return apiFetch<import('@/types/api').PaginatedResponse<import('@/types/api').OrderDto>>(
      `/api/orders${qs ? `?${qs}` : ''}`
    );
  },

  getMyOrders: (page = 1) =>
    apiFetch<import('@/types/api').PaginatedResponse<import('@/types/api').OrderDto>>(
      `/api/orders/my?page=${page}`
    ),

  // Wastage Logs
  logWastage: (data: {
    batchId: string; quantityLost: number; reasonCode: string; notes?: string;
  }) => apiFetch<{ wastageLogId: string; estimatedCostBasisValue: number; batchStatus: string }>(
    '/api/wastelogs', { method: 'POST', body: data }
  ),

  getWasteLogs: (params?: { page?: number }) => {
    const qs = buildQs(params);
    return apiFetch<import('@/types/api').PaginatedResponse<import('@/types/api').WastageLogDto>>(
      `/api/wastelogs${qs ? `?${qs}` : ''}`
    );
  },

  // Analytics
  getAnalyticsDashboard: () =>
    apiFetch<import('@/types/api').AnalyticsSummaryDto>('/api/analytics/dashboard'),

  getVendorSpoilage: () =>
    apiFetch<import('@/types/api').VendorSpoilageDto[]>('/api/analytics/vendor-spoilage'),

  getMonthlyDemand: (months = 12) =>
    apiFetch<import('@/types/api').MonthlyDemandDto[]>(`/api/analytics/monthly-demand?months=${months}`),
};
