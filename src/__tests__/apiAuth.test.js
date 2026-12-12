import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./vite-env-loader.mjs", import.meta.url);

const { login, signup, getCurrentUser, logout } = await import("../db/apiAuth.js");

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe("apiAuth", () => {
  const originalFetch = globalThis.fetch;
  const originalLocalStorage = globalThis.localStorage;
  const originalConsoleError = console.error;

  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    globalThis.localStorage = originalLocalStorage;
    console.error = originalConsoleError;
  });

  it("login stores JWT token and user with user_metadata in localStorage", async () => {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, "/api/auth/login");
      assert.equal(options.method, "POST");
      assert.deepEqual(JSON.parse(options.body), {
        email: "alice@trimrr.io",
        password: "secret",
      });
      return new Response(
        JSON.stringify({
          token: "jwt-123",
          user: {
            id: 1,
            email: "alice@trimrr.io",
            name: "Alice",
            profilePic: "/uploads/dp-1.png",
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    const user = await login({ email: "alice@trimrr.io", password: "secret" });
    assert.equal(user.role, "authenticated");
    assert.deepEqual(user.user_metadata, {
      name: "Alice",
      profile_pic: "/uploads/dp-1.png",
    });
    assert.equal(localStorage.getItem("token"), "jwt-123");
    assert.deepEqual(JSON.parse(localStorage.getItem("user")), user);
  });

  it("login throws Invalid credentials when token is missing in response", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ user: { id: 1 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });

    await assert.rejects(() => login({ email: "a@b.com", password: "pw" }), {
      message: "Invalid credentials",
    });
  });

});
