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

});
