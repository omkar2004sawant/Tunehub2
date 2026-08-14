/**
 * Centralized API client for the TuneHub MERN backend.
 * Uses fetch with credentials (cookies) for JWT auth.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

type ApiResponse<T = unknown> = {
  success: boolean;
  message: string;
  data?: T;
  errors?: string[];
};

async function request<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
  });

  const json = await res.json().catch(() => ({
    success: false,
    message: 'Network error — please try again',
  }));

  if (!res.ok || !json.success) {
    const error = new Error(json.message || `Request failed (${res.status})`) as Error & {
      status: number;
      errors?: string[];
    };
    error.status = res.status;
    error.errors = json.errors;
    throw error;
  }

  return json as ApiResponse<T>;
}

export const api = {
  get: <T = unknown>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T = unknown>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  patch: <T = unknown>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  put: <T = unknown>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  delete: <T = unknown>(path: string) => request<T>(path, { method: 'DELETE' }),

  upload: async <T = unknown>(path: string, formData: FormData) => {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });
    const json = await res.json().catch(() => ({
      success: false,
      message: 'Network error — please try again',
    }));
    if (!res.ok || !json.success) {
      const error = new Error(json.message || `Upload failed (${res.status})`) as Error & {
        status: number;
      };
      error.status = res.status;
      throw error;
    }
    return json as ApiResponse<T>;
  },
};
