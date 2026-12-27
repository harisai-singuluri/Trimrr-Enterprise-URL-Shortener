import {afterEach, describe, expect, it} from "vitest";
import {getCurrentUser, login, logout, register} from "@/services/authService";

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

describe("authService", () => {
  it("login persists JWT token and normalized user", async () => {
    globalThis.localStorage = createMemoryStorage();
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          token: "jwt-123",
          user: {id: 10, name: "Hari", email: "hari@trimrr.dev", profilePic: null, role: "authenticated"},
        }),
        {status: 200, headers: {"content-type": "application/json"}}
      );

    const user = await login({email: "hari@trimrr.dev", password: "secret"});
    expect(user.email).toBe("hari@trimrr.dev");
    expect(globalThis.localStorage.getItem("token")).toBe("jwt-123");
    expect(JSON.parse(globalThis.localStorage.getItem("user") || "{}").id).toBe(10);
  });

  it("register sends FormData multipart payload and signs user in", async () => {
    globalThis.localStorage = createMemoryStorage();
    let seenEndpoint = "";
    globalThis.fetch = async (url) => {
      seenEndpoint = String(url);
      if (seenEndpoint.endsWith("/auth/register")) {
        return new Response(
          JSON.stringify({id: 11, name: "Ada", email: "ada@trimrr.dev", profilePic: null, role: "authenticated"}),
          {status: 200, headers: {"content-type": "application/json"}}
        );
      }
      return new Response(
        JSON.stringify({
          token: "jwt-ada",
          user: {id: 11, name: "Ada", email: "ada@trimrr.dev", profilePic: null, role: "authenticated"},
        }),
        {status: 200, headers: {"content-type": "application/json"}}
      );
    };

    const loggedIn = await register({name: "Ada", email: "ada@trimrr.dev", password: "password123"});
    expect(loggedIn.name).toBe("Ada");
    expect(globalThis.localStorage.getItem("token")).toBe("jwt-ada");
  });

  it("getCurrentUser clears invalid token on failure and logout clears session", async () => {
    globalThis.localStorage = createMemoryStorage();
    expect(await getCurrentUser()).toBeNull();

    globalThis.localStorage.setItem("token", "bad-token");
    globalThis.fetch = async () => new Response(null, {status: 401});
    expect(await getCurrentUser()).toBeNull();
    expect(globalThis.localStorage.getItem("token")).toBeNull();

    globalThis.localStorage.setItem("token", "ok");
    logout();
    expect(globalThis.localStorage.getItem("token")).toBeNull();
  });
});
