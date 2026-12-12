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

  it("signup sends FormData to /auth/register and immediately logs in", async () => {
    const calls = [];
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options });
      if (url === "/api/auth/register") {
        assert.ok(options.body instanceof FormData);
        assert.equal(options.body.get("name"), "Bob");
        assert.equal(options.body.get("email"), "bob@trimrr.io");
        assert.equal(options.body.get("password"), "pw123456");
        return new Response(JSON.stringify({ id: 2, email: "bob@trimrr.io" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({
          token: "bob-jwt",
          user: { id: 2, email: "bob@trimrr.io", name: "Bob", profilePic: "https://dicebear.test/bob" },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    const loggedIn = await signup({
      name: "Bob",
      email: "bob@trimrr.io",
      password: "pw123456",
      profile_pic: new Blob(["png"], { type: "image/png" }),
    });

    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, "/api/auth/register");
    assert.equal(calls[1].url, "/api/auth/login");
    assert.equal(loggedIn.email, "bob@trimrr.io");
    assert.equal(localStorage.getItem("token"), "bob-jwt");
  });

  it("getCurrentUser returns null without token, refreshes valid user, and clears stale token on failure", async () => {
    assert.equal(await getCurrentUser(), null);

    localStorage.setItem("token", "valid-jwt");
    globalThis.fetch = async (url) => {
      assert.equal(url, "/api/auth/me");
      return new Response(
        JSON.stringify({ id: 3, email: "me@trimrr.io", name: "Me", profilePic: "/uploads/me.png" }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    const me = await getCurrentUser();
    assert.equal(me.name, "Me");
    assert.equal(me.user_metadata.profile_pic, "/uploads/me.png");

    console.error = () => {};
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Expired" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });

    const failed = await getCurrentUser();
    assert.equal(failed, null);
    assert.equal(localStorage.getItem("token"), null);
    assert.equal(localStorage.getItem("user"), null);
  });

  it("logout clears token and user from localStorage", async () => {
    localStorage.setItem("token", "t");
    localStorage.setItem("user", "u");

    await logout();

    assert.equal(localStorage.getItem("token"), null);
    assert.equal(localStorage.getItem("user"), null);
  });
});
