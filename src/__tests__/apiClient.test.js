import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./vite-env-loader.mjs", import.meta.url);

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

let loadSeq = 0;
async function loadApiClientWithEnv(env = {}) {
  globalThis.__TEST_VITE_ENV__ = env;
  loadSeq += 1;
  return import(`../db/apiClient.js?case=${loadSeq}`);
}

describe("apiClient & resolveAssetUrl", () => {
  const originalFetch = globalThis.fetch;
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    globalThis.localStorage = originalLocalStorage;
    delete globalThis.__TEST_VITE_ENV__;
  });

  it("normalizes VITE_API_BASE_URL and resolves relative asset URLs", async () => {
    const { resolveAssetUrl, apiClient } = await loadApiClientWithEnv({
      VITE_API_BASE_URL: "https://api.trimrr.example/",
    });

    assert.equal(resolveAssetUrl(null), null);
    assert.equal(resolveAssetUrl(""), null);
    assert.equal(resolveAssetUrl("https://cdn.example/pic.png"), "https://cdn.example/pic.png");
    assert.equal(resolveAssetUrl("http://cdn.example/pic.png"), "http://cdn.example/pic.png");
    assert.equal(resolveAssetUrl("data:image/png;base64,ABC"), "data:image/png;base64,ABC");
    assert.equal(resolveAssetUrl("blob:https://trimrr.io/123"), "blob:https://trimrr.io/123");
    assert.equal(resolveAssetUrl("/uploads/dp-1.png"), "https://api.trimrr.example/uploads/dp-1.png");
    assert.equal(resolveAssetUrl("uploads/dp-1.png"), "https://api.trimrr.example/uploads/dp-1.png");

    let calledUrl;
    globalThis.fetch = async (url) => {
      calledUrl = url;
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    await apiClient("/urls");
    assert.equal(calledUrl, "https://api.trimrr.example/api/urls");
  });

  it("defaults to /api when VITE_API_BASE_URL is unset and keeps /api suffix when already present", async () => {
    const defaultMod = await loadApiClientWithEnv({});
    assert.equal(defaultMod.resolveAssetUrl("/uploads/a.png"), "/uploads/a.png");

    const withApiMod = await loadApiClientWithEnv({
      VITE_API_BASE_URL: "https://backend.trimrr.example/api/",
    });
    assert.equal(
      withApiMod.resolveAssetUrl("/uploads/a.png"),
      "https://backend.trimrr.example/uploads/a.png"
    );
  });

});
