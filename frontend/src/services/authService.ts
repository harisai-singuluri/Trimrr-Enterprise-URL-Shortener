import {
  clearAuthStorage,
  getAuthToken,
  setAuthToken,
  setStoredUser,
} from "@/lib/storage";
import {apiClient} from "./apiClient";
import type {AuthResponse, LoginPayload, RegisterPayload, User} from "@/types/auth";

export async function login(payload: LoginPayload): Promise<User> {
  const response = await apiClient<AuthResponse>("/auth/login", {
    method: "POST",
    body: payload,
  });

  if (!response?.token || !response?.user) {
    throw new Error("Invalid credentials");
  }

  const user: User = {
    ...response.user,
    role: response.user.role || "authenticated",
  };
  setAuthToken(response.token);
  setStoredUser(user);
  return user;
}

export async function register(payload: RegisterPayload): Promise<User> {
  const formData = new FormData();
  formData.append("name", payload.name);
  formData.append("email", payload.email);
  formData.append("password", payload.password);
  if (payload.profilePic) {
    formData.append("profilePic", payload.profilePic);
  }

  const created = await apiClient<User>("/auth/register", {
    method: "POST",
    body: formData,
  });

  if (!created) {
    throw new Error("Registration failed");
  }

  return await login({
    email: payload.email,
    password: payload.password,
  });
}

export async function getCurrentUser(): Promise<User | null> {
  if (!getAuthToken()) {
    return null;
  }

  try {
    const user = await apiClient<User>("/auth/me", {method: "GET"});
    const normalized: User = {
      ...user,
      role: user.role || "authenticated",
    };
    setStoredUser(normalized);
    return normalized;
  } catch {
    clearAuthStorage();
    return null;
  }
}

export function logout(): void {
  clearAuthStorage();
}
