let RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").trim();
RAW_BASE_URL = RAW_BASE_URL.endsWith("/") ? RAW_BASE_URL.slice(0, -1) : RAW_BASE_URL;

// If user provided backend domain without /api (e.g. https://xyz.onrender.com), automatically append /api
if (RAW_BASE_URL.startsWith("http") && !RAW_BASE_URL.endsWith("/api")) {
  RAW_BASE_URL = `${RAW_BASE_URL}/api`;
}

const BASE_URL = RAW_BASE_URL;

const BACKEND_ORIGIN = BASE_URL.startsWith("http")
  ? BASE_URL.replace(/\/api$/, "")
  : "";

/**
 * Resolves relative backend asset paths (e.g. `/uploads/...`) against the configured remote backend origin.
 */
export function resolveAssetUrl(path) {
  if (!path) return null;
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return BACKEND_ORIGIN ? `${BACKEND_ORIGIN}${normalizedPath}` : normalizedPath;
}

const STATUS_FALLBACK_MESSAGES = {
  401: "Authentication required or invalid credentials.",
  403: "Access denied. You do not have permission to perform this action.",
  429: "Too many requests. Please wait a moment and try again.",
};

export async function apiClient(endpoint, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // If the body is NOT FormData, default to application/json
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    if (typeof options.body === "object") {
      options.body = JSON.stringify(options.body);
    }
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    // If token is invalid or user was removed after restart, clear stale credentials
    if (response.status === 401 && !endpoint.includes("/auth/login")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }

    let errorMessage =
      STATUS_FALLBACK_MESSAGES[response.status] ||
      response.statusText ||
      "An error occurred";

    try {
      const errorData = await response.json();
      if (errorData?.message) {
        errorMessage = errorData.message;
      } else if (errorData?.error && !STATUS_FALLBACK_MESSAGES[response.status]) {
        errorMessage = errorData.error;
      }
    } catch {
      // Keep status-aware fallback when response body is not JSON
    }

    throw new Error(errorMessage);
  }

  // Handle empty responses (like 204 No Content or delete requests)
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return await response.json();
  }
  return null;
}
