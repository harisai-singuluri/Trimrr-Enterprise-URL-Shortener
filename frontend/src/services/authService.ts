import {apiClient} from "./apiClient";
import type {AuthResponse, LoginPayload, RegisterPayload, User} from "@/types/auth";

function persistSession(token: string | null, user: User): void {
  if (typeof globalThis.localStorage === "undefined") {
    return;
  }
  if (token) {
    globalThis.localStorage.setItem("token", token);
  }
  globalThis.localStorage.setItem("user", JSON.stringify(user));
}

export function clearSessionStorage(): void {
  if (typeof globalThis.localStorage === "undefined") {
    return;
  }
  globalThis.localStorage.removeItem("token");
  globalThis.localStorage.removeItem("user");
}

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
  persistSession(response.token, user);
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
  if (typeof globalThis.localStorage === "undefined") {
    return null;
  }
  const token = globalThis.localStorage.getItem("token");
  if (!token) {
    return null;
  }

  try {
    const user = await apiClient<User>("/auth/me", {method: "GET"});
    const normalized: User = {
      ...user,
      role: user.role || "authenticated",
    };
    persistSession(null, normalized);
    return normalized;
  } catch {
    clearSessionStorage();
    return null;
  }
}

export function logout(): void {
  clearSessionStorage();
}
