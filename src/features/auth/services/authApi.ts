import { apiClient, DEFAULT_API_BASE } from "../../../shared/services/apiClient";

export const AUTH_TOKEN_KEY = "asemanyar_auth_token";

export interface AuthUser {
  id: number;
  email: string;
  full_name?: string | null;
  auth_provider?: string;
  avatar_url?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string): void {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function clearStoredAuthToken(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return apiClient<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return apiClient<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  return apiClient<AuthUser>("/auth/me", {
    method: "GET",
  });
}

export async function logoutUser(): Promise<void> {
  try {
    await apiClient<{ message: string }>("/auth/logout", {
      method: "POST",
    });
  } catch {
    // Stateless JWT logout; ignore network failures on sign-out
  }
}

export function getGoogleOAuthLoginUrl(): string {
  const base = DEFAULT_API_BASE.replace(/\/$/, "");
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const query = origin ? `?origin=${encodeURIComponent(origin)}` : "";
  return `${base}/auth/google/login${query}`;
}
