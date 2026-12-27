import {ApiError, type ApiErrorBody} from "@/types/api";

const STATUS_FALLBACK_MESSAGES: Record<number, string> = {
  401: "Authentication required or invalid credentials.",
  403: "Access denied. You do not have permission to perform this action.",
  429: "Too many requests. Please wait a moment and try again.",
};

export function resolveApiBaseUrl(rawUrl = process.env.NEXT_PUBLIC_API_BASE_URL): string {
  let normalized = (rawUrl || "/api").trim();
  if (normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }
  if (normalized.startsWith("http") && !normalized.endsWith("/api")) {
    normalized = `${normalized}/api`;
  }
  return normalized || "/api";
}

export function resolveAssetUrl(path: string | null | undefined, apiBaseUrl?: string): string | null {
  if (!path) return null;
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }

  const baseUrl = resolveApiBaseUrl(apiBaseUrl);
  const backendOrigin = baseUrl.startsWith("http") ? baseUrl.replace(/\/api$/, "") : "";
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return backendOrigin ? `${backendOrigin}${normalizedPath}` : normalizedPath;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

function getStoredToken(): string | null {
  if (typeof globalThis.localStorage === "undefined") {
    return null;
  }
  return globalThis.localStorage.getItem("token");
}

function clearStoredSession(): void {
  if (typeof globalThis.localStorage === "undefined") {
    return;
  }
  globalThis.localStorage.removeItem("token");
  globalThis.localStorage.removeItem("user");
}

export async function apiClient<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let preparedBody: BodyInit | undefined;
  if (options.body !== undefined && options.body !== null) {
    if (
      typeof FormData !== "undefined" &&
      options.body instanceof FormData
    ) {
      preparedBody = options.body;
    } else if (typeof options.body === "string") {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      preparedBody = options.body;
    } else {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      preparedBody = JSON.stringify(options.body);
    }
  }

  const baseUrl = resolveApiBaseUrl();
  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers,
    body: preparedBody,
  });

  if (!response.ok) {
    if (response.status === 401 && !endpoint.includes("/auth/login")) {
      clearStoredSession();
    }

    let message =
      STATUS_FALLBACK_MESSAGES[response.status] ||
      response.statusText ||
      "Request failed";
    let fieldErrors: Record<string, string> | undefined;

    try {
      const errorBody = (await response.json()) as ApiErrorBody;
      if (errorBody?.message) {
        message = errorBody.message;
      } else if (errorBody?.error && !STATUS_FALLBACK_MESSAGES[response.status]) {
        message = errorBody.error;
      }
      if (errorBody?.errors) {
        fieldErrors = errorBody.errors;
      }
    } catch {
      // Preserve status-aware message if body is empty or non-JSON.
    }

    throw new ApiError(message, response.status, fieldErrors);
  }

  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  return undefined as T;
}
