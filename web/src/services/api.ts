import { Platform } from 'react-native';
import {
  AdminStats,
  Advisor,
  AdvisorBooking,
  AdvisorReview,
  AiConversation,
  AiMessage,
  Animal,
  AppNotification,
  AuditLog,
  BookingMessage,
  BreedingRecord,
  Farm,
  FarmerProfile,
  FarmJob,
  FeedRecord,
  HealthRecord,
  JobApplication,
  KnowledgeDoc,
  LearningMaterial,
  LearningProgress,
  Order,
  OrderItem,
  Product,
  SellerProfile,
  User,
} from '../types/api';

const TOKEN_KEY = 'animal_farm_token';
const API_URL_KEY = 'animal_farm_api_url';
const DEFAULT_API_URL =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL?.trim()) ||
  'http://localhost:5000/api';

const memoryStorage: Record<string, string> = {};

export const storage = {
  get(key: string): string | null {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return memoryStorage[key] ?? null;
  },
  set(key: string, value: string): void {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    } else {
      memoryStorage[key] = value;
    }
  },
  remove(key: string): void {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    } else {
      delete memoryStorage[key];
    }
  },
};

export function getApiBaseUrl(): string {
  return (storage.get(API_URL_KEY) || DEFAULT_API_URL).replace(/\/+$/, '');
}

export function setApiBaseUrl(url: string): void {
  const clean = url.trim().replace(/\/+$/, '');
  if (clean) storage.set(API_URL_KEY, clean);
  else storage.remove(API_URL_KEY);
}

export function parseJsonList(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => String(v));
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map((v) => String(v)) : [];
    } catch {
      return value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    auth?: boolean;
    query?: Record<string, string | number | boolean | undefined | null>;
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = true, query } = options;
  const base = getApiBaseUrl();
  let url = `${base}${path}`;

  if (query) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.append(k, String(v));
      }
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = storage.get(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server right now. Please try again in a moment.',
      0
    );
  }

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `HTTP ${res.status}` };
  }

  if (!res.ok) {
    throw new ApiError(
      (data.error as string) || (data.message as string) || `Request failed (${res.status})`,
      res.status
    );
  }

  return data as T;
}

export const tokenStore = {
  get: () => storage.get(TOKEN_KEY),
  set: (t: string) => storage.set(TOKEN_KEY, t),
  clear: () => storage.remove(TOKEN_KEY),
};

export const api = {
  health: () =>
    request<{
      status: string;
      database_connected?: boolean;
      database_error?: string;
      message: string;
      timestamp: string;
    }>('/health', { auth: false }),

  auth: {
    login: (email: string, password: string) =>
      request<{ message: string; token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      }),
    register: (payload: {
      full_name: string;
      email: string;
      phone_number: string;
      password: string;
      role: string;
    }) =>
      request<{ message: string; token: string; user: User }>('/auth/register', {
        method: 'POST',
        body: payload,
        auth: false,
      }),
    me: () =>
      request<{ user: User; profile: FarmerProfile | Advisor | SellerProfile | null }>('/auth/me'),
    updateMe: (payload: { full_name?: string; phone_number?: string }) =>
      request<{ user: User }>('/auth/me', { method: 'PATCH', body: payload }),
    changePassword: (current_password: string, new_password: string) =>
      request<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: { current_password, new_password },
      }),
  },

  farmers: {
    getProfile: () => request<{ farmer: FarmerProfile & User }>('/farmers/profile'),
    updateProfile: (payload: { location?: string; preferred_language?: string; bio?: string }) =>
      request<{ farmer: FarmerProfile }>('/farmers/profile', { method: 'PATCH', body: payload }),
  },

  farms: {
    list: () => request<{ farms: Farm[] }>('/farms'),
    create: (payload: Partial<Farm>) =>
      request<{ farm: Farm }>('/farms', { method: 'POST', body: payload }),
    update: (id: number, payload: Partial<Farm>) =>
      request<{ farm: Farm }>(`/farms/${id}`, { method: 'PATCH', body: payload }),
    remove: (id: number) => request<{ message: string }>(`/farms/${id}`, { method: 'DELETE' }),
  },

  animals: {
    list: (query?: { farm_id?: number; species?: string; status?: string }) =>
      request<{ animals: Animal[] }>('/animals', { query }),
    get: (id: number) => request<{ animal: Animal }>(`/animals/${id}`),
    create: (payload: Partial<Animal>) =>
      request<{ animal: Animal }>('/animals', { method: 'POST', body: payload }),
    update: (id: number, payload: Partial<Animal>) =>
      request<{ animal: Animal }>(`/animals/${id}`, { method: 'PATCH', body: payload }),
    remove: (id: number) => request<{ message: string }>(`/animals/${id}`, { method: 'DELETE' }),
    health: {
      list: (animalId: number) =>
        request<{ records: HealthRecord[] }>(`/animals/${animalId}/health`),
      create: (animalId: number, payload: Partial<HealthRecord>) =>
        request<{ record: HealthRecord }>(`/animals/${animalId}/health`, {
          method: 'POST',
          body: payload,
        }),
    },
    feed: {
      list: (animalId: number) => request<{ records: FeedRecord[] }>(`/animals/${animalId}/feed`),
      create: (animalId: number, payload: Partial<FeedRecord>) =>
        request<{ record: FeedRecord }>(`/animals/${animalId}/feed`, {
          method: 'POST',
          body: payload,
        }),
    },
    breeding: {
      list: (animalId: number) =>
        request<{ records: BreedingRecord[] }>(`/animals/${animalId}/breeding`),
      create: (animalId: number, payload: Partial<BreedingRecord>) =>
        request<{ record: BreedingRecord }>(`/animals/${animalId}/breeding`, {
          method: 'POST',
          body: payload,
        }),
    },
  },

  ai: {
    ask: (payload: { question: string; animal_id?: number | null; conversation_id?: number | null }) =>
      request<{
        answer: string;
        riskLevel: string;
        sources: string[];
        recommendAdvisor: boolean;
        conversation_id?: number;
      }>('/ai/ask', { method: 'POST', body: payload }),
    conversations: () => request<{ conversations: AiConversation[] }>('/ai/conversations'),
    messages: (id: number) => request<{ messages: AiMessage[] }>(`/ai/conversations/${id}`),
  },

  advisors: {
    list: (query?: { specialization?: string; location?: string; verified?: boolean }) =>
      request<{ advisors: Advisor[] }>('/advisors', {
        auth: false,
        query: query
          ? {
              specialization: query.specialization,
              location: query.location,
              verified: query.verified ? 'true' : undefined,
            }
          : undefined,
      }),
    get: (id: number) =>
      request<{ advisor: Advisor; reviews: AdvisorReview[] }>(`/advisors/${id}`, { auth: false }),
    myProfile: () => request<{ advisor: Advisor }>('/advisors/profile/me'),
    updateMyProfile: (payload: Record<string, unknown>) =>
      request<{ advisor: Advisor }>('/advisors/profile/me', { method: 'PATCH', body: payload }),
    bookings: {
      list: () => request<{ bookings: AdvisorBooking[] }>('/advisors/bookings'),
      create: (payload: Record<string, unknown>) =>
        request<{ booking: AdvisorBooking }>('/advisors/bookings', {
          method: 'POST',
          body: payload,
        }),
      updateStatus: (id: number, status: string, confirmed_datetime?: string) =>
        request<{ booking: AdvisorBooking }>(`/advisors/bookings/${id}/status`, {
          method: 'PATCH',
          body: { status, confirmed_datetime },
        }),
      submitReport: (
        id: number,
        payload: {
          observations: string;
          assessment?: string;
          recommendations?: string;
          follow_up_date?: string;
        }
      ) =>
        request<{ report: unknown }>(`/advisors/bookings/${id}/report`, {
          method: 'POST',
          body: payload,
        }),
      submitReview: (id: number, payload: { rating: number; review_text?: string }) =>
        request<{ review: AdvisorReview }>(`/advisors/bookings/${id}/review`, {
          method: 'POST',
          body: payload,
        }),
      messages: (id: number) =>
        request<{
          messages: BookingMessage[];
          animal: {
            id: number;
            name?: string | null;
            tag_id?: string | null;
            species?: string | null;
            breed?: string | null;
            status?: string | null;
            weight_kg?: number | string | null;
          } | null;
        }>(`/advisors/bookings/${id}/messages`),
      animalStatus: (id: number) =>
        request<{
          access_status: 'none' | 'requested' | 'granted' | string;
          animal: Animal | null;
          health_records: HealthRecord[];
          feed_records: FeedRecord[];
        }>(`/advisors/bookings/${id}/animal-status`),
      askStatus: (id: number, question: string) =>
        request<{ message: BookingMessage }>(`/advisors/bookings/${id}/ask-status`, {
          method: 'POST',
          body: { question },
        }),
      replyStatus: (
        id: number,
        payload: { message: string; animal_status?: string; grant_access?: boolean }
      ) =>
        request<{ message: BookingMessage; animal_access_status?: string }>(
          `/advisors/bookings/${id}/reply-status`,
          {
            method: 'POST',
            body: payload,
          }
        ),
    },
  },

  marketplace: {
    products: (query?: {
      category?: string;
      search?: string;
      min_price?: string;
      max_price?: string;
    }) => request<{ products: Product[] }>('/marketplace/products', { auth: false, query }),
    product: (id: number) =>
      request<{ product: Product }>(`/marketplace/products/${id}`, { auth: false }),
    createProduct: (payload: Record<string, unknown>) =>
      request<{ product: Product }>('/marketplace/products', { method: 'POST', body: payload }),
    updateProduct: (id: number, payload: Record<string, unknown>) =>
      request<{ product: Product }>(`/marketplace/products/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    deleteProduct: (id: number) =>
      request<{ message: string }>(`/marketplace/products/${id}`, { method: 'DELETE' }),
    sellerProfile: () => request<{ seller: SellerProfile }>('/marketplace/seller/profile'),
    updateSellerProfile: (payload: {
      business_name?: string;
      location?: string;
      description?: string;
    }) =>
      request<{ seller: SellerProfile }>('/marketplace/seller/profile', {
        method: 'PATCH',
        body: payload,
      }),
    orders: {
      list: () => request<{ orders: Order[] }>('/marketplace/orders'),
      get: (id: number) =>
        request<{ order: Order; items: OrderItem[] }>(`/marketplace/orders/${id}`),
      create: (payload: {
        items: { product_id: number; quantity: number }[];
        delivery_address?: string;
        notes?: string;
      }) => request<{ order: Order; items: OrderItem[] }>('/marketplace/orders', { method: 'POST', body: payload }),
      updateStatus: (id: number, status: string) =>
        request<{ order: Order }>(`/marketplace/orders/${id}/status`, {
          method: 'PATCH',
          body: { status },
        }),
    },
  },

  jobs: {
    list: (query?: { location?: string; job_type?: string; search?: string }) =>
      request<{ jobs: FarmJob[] }>('/jobs', { auth: false, query }),
    get: (id: number) => request<{ job: FarmJob }>(`/jobs/${id}`, { auth: false }),
    myPosted: () => request<{ jobs: FarmJob[] }>('/jobs/my/posted'),
    myApplications: () => request<{ applications: JobApplication[] }>('/jobs/my/applications'),
    create: (payload: Record<string, unknown>) =>
      request<{ job: FarmJob }>('/jobs', { method: 'POST', body: payload }),
    update: (id: number, payload: Record<string, unknown>) =>
      request<{ job: FarmJob }>(`/jobs/${id}`, { method: 'PATCH', body: payload }),
    close: (id: number) => request<{ message: string }>(`/jobs/${id}`, { method: 'DELETE' }),
    apply: (id: number, payload: Record<string, unknown>) =>
      request<{ application: JobApplication }>(`/jobs/${id}/apply`, {
        method: 'POST',
        body: payload,
      }),
    applications: (jobId: number) =>
      request<{ applications: JobApplication[] }>(`/jobs/${jobId}/applications`),
    updateApplicationStatus: (applicationId: number, status: string) =>
      request<{ application: JobApplication }>(`/jobs/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: { status },
      }),
  },

  learning: {
    list: (query?: { category?: string; content_type?: string; search?: string }) =>
      request<{ materials: LearningMaterial[] }>('/learning', { auth: false, query }),
    get: (id: number) =>
      request<{ material: LearningMaterial }>(`/learning/${id}`, { auth: false }),
    myPosted: () => request<{ materials: LearningMaterial[] }>('/learning/my/posted'),
    forMyAnimals: () =>
      request<{ species: string[]; categories: string[]; materials: LearningMaterial[] }>(
        '/learning/for-my-animals'
      ),
    myProgress: () => request<{ progress: LearningProgress[] }>('/learning/progress/my'),
    updateProgress: (materialId: number, progress_percent: number) =>
      request<{ progress: LearningProgress }>(`/learning/${materialId}/progress`, {
        method: 'POST',
        body: { progress_percent },
      }),
    create: (payload: Record<string, unknown>) =>
      request<{
        material: LearningMaterial;
        notified_farmers?: number;
        target_species?: string | null;
      }>('/learning', {
        method: 'POST',
        body: payload,
      }),
    update: (id: number, payload: Record<string, unknown>) =>
      request<{ material: LearningMaterial }>(`/learning/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    remove: (id: number) =>
      request<{ message: string }>(`/learning/${id}`, { method: 'DELETE' }),
  },

  notifications: {
    list: (unread_only?: boolean) =>
      request<{ notifications: AppNotification[]; unread_count: number }>('/notifications', {
        query: unread_only ? { unread_only: 'true' } : undefined,
      }),
    markRead: (id: number) =>
      request<{ notification: AppNotification }>(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllRead: () =>
      request<{ message: string }>('/notifications/read-all', { method: 'PATCH' }),
    remove: (id: number) =>
      request<{ message: string }>(`/notifications/${id}`, { method: 'DELETE' }),
  },

  admin: {
    stats: () => request<{ stats: AdminStats }>('/admin/stats'),
    users: (query?: { role?: string; search?: string }) =>
      request<{ users: User[] }>('/admin/users', { query }),
    setUserStatus: (id: number, is_active: boolean) =>
      request<{ user: User }>(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: { is_active },
      }),
    verifyAdvisor: (id: number, is_verified: boolean) =>
      request<{ advisor: Advisor }>(`/admin/advisors/${id}/verify`, {
        method: 'PATCH',
        body: { is_verified },
      }),
    verifySeller: (id: number, is_verified: boolean) =>
      request<{ seller: SellerProfile }>(`/admin/sellers/${id}/verify`, {
        method: 'PATCH',
        body: { is_verified },
      }),
    knowledge: {
      list: () => request<{ documents: KnowledgeDoc[] }>('/admin/knowledge'),
      create: (payload: Partial<KnowledgeDoc>) =>
        request<{ document: KnowledgeDoc }>('/admin/knowledge', { method: 'POST', body: payload }),
      update: (id: number, payload: Partial<KnowledgeDoc>) =>
        request<{ document: KnowledgeDoc }>(`/admin/knowledge/${id}`, {
          method: 'PATCH',
          body: payload,
        }),
      remove: (id: number) =>
        request<{ message: string }>(`/admin/knowledge/${id}`, { method: 'DELETE' }),
    },
    auditLogs: () => request<{ logs: AuditLog[] }>('/admin/audit-logs'),
  },
};
