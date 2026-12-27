import {afterEach, describe, expect, it} from "vitest";
import {
  apiClient,
  resolveApiBaseUrl,
  resolveAssetUrl,
} from "@/services/apiClient";
import {ApiError} from "@/types/api";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => {
      store.delete(key);
    },
    setItem: (key, value) => {
      store.set(key, String(value));
    },
  };
}

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("apiClient & URL normalization", () => {
  it("normalizes API base URLs with or without trailing slash or /api suffix", () => {
    expect(resolveApiBaseUrl(undefined)).toBe("/api");
    expect(resolveApiBaseUrl("https://api.trimrr.dev/")).toBe("https://api.trimrr.dev/api");
    expect(resolveApiBaseUrl("https://api.trimrr.dev/api/")).toBe("https://api.trimrr.dev/api");
  });

  it("resolves asset paths against remote backend origins", () => {
    expect(resolveAssetUrl(null)).toBeNull();
    expect(resolveAssetUrl("https://cdn.example.com/a.png")).toBe("https://cdn.example.com/a.png");
    expect(resolveAssetUrl("data:image/png;base64,ABC")).toBe("data:image/png;base64,ABC");
    expect(resolveAssetUrl("uploads/avatar.png", "https://api.trimrr.dev")).toBe(
      "https://api.trimrr.dev/uploads/avatar.png"
    );
  });

  it("attaches Bearer token and JSON Content-Type while leaving FormData headers clean", async () => {
    globalThis.localStorage = createMemoryStorage();
    globalThis.localStorage.setItem("token", "jwt-token-123");

    const captured: Array<{auth: string | null; contentType: string | null; body: unknown}> = [];
    globalThis.fetch = async (_url, init) => {
      const headers = new Headers(init?.headers);
      captured.push({
        auth: headers.get("Authorization"),
        contentType: headers.get("Content-Type"),
        body: init?.body,
      });
      return new Response(JSON.stringify({ok: true}), {
        status: 200,
        headers: {"content-type": "application/json"},
      });
    };

    const jsonRes = await apiClient<{ok: boolean}>("/urls", {
      method: "POST",
      body: {title: "Demo"},
    });
    expect(jsonRes).toEqual({ok: true});
    expect(captured[0]?.auth).toBe("Bearer jwt-token-123");
    expect(captured[0]?.contentType).toBe("application/json");
    expect(captured[0]?.body).toBe('{"title":"Demo"}');

    const fd = new FormData();
    fd.append("name", "Ari");
    await apiClient("/auth/register", {method: "POST", body: fd});
    expect(captured[1]?.contentType).toBeNull();
  });

  it("evicts stale session on 401 except /auth/login and throws typed ApiError", async () => {
    globalThis.localStorage = createMemoryStorage();
    globalThis.localStorage.setItem("token", "old-jwt");
    globalThis.localStorage.setItem("user", '{"id":1}');

    globalThis.fetch = async () =>
      new Response(JSON.stringify({message: "Session expired"}), {
        status: 401,
        headers: {"content-type": "application/json"},
      });

    await expect(apiClient("/urls")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      message: "Session expired",
    } satisfies Partial<ApiError>);

    expect(globalThis.localStorage.getItem("token")).toBeNull();
    expect(globalThis.localStorage.getItem("user")).toBeNull();
  });
});
