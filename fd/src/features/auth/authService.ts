import { api } from '@/lib/api';
import type { User } from '@/types';

export type SignUpData = {
  email: string;
  password: string;
  username: string;
  displayName?: string;
};

export type SignInData = {
  email: string;
  password: string;
};

export type AuthResult = {
  user: User | null;
  error: string | null;
};

type AuthResponse = {
  user: User;
};

export async function signUp(data: SignUpData): Promise<AuthResult> {
  try {
    const res = await api.post<AuthResponse>('/auth/signup', data);
    return { user: res.data?.user ?? null, error: null };
  } catch (err) {
    return { user: null, error: (err as Error).message };
  }
}

export async function verifyEmail(token: string): Promise<{ error: string | null }> {
  try {
    await api.post('/auth/verify-email', { token });
    return { error: null };
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export async function signIn(data: SignInData): Promise<AuthResult> {
  try {
    const res = await api.post<AuthResponse>('/auth/login', data);
    return { user: res.data?.user ?? null, error: null };
  } catch (err) {
    return { user: null, error: (err as Error).message };
  }
}

export async function signOut(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } catch {
    // ignore — cookie is cleared client-side too
  }
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await api.get<AuthResponse>('/auth/me');
    return res.data?.user ?? null;
  } catch {
    return null;
  }
}

export async function forgotPassword(email: string): Promise<{ error: string | null }> {
  try {
    await api.post('/auth/forgot-password', { email });
    return { error: null };
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export async function resetPassword(
  token: string,
  password: string
): Promise<{ error: string | null }> {
  try {
    await api.post('/auth/reset-password', { token, password });
    return { error: null };
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ error: string | null }> {
  try {
    await api.patch('/auth/change-password', { currentPassword, newPassword });
    return { error: null };
  } catch (err) {
    return { error: (err as Error).message };
  }
}
