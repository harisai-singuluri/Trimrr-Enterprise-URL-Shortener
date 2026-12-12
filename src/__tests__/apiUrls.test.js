import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./vite-env-loader.mjs", import.meta.url);

const {
  getUrls,
  getUrl,
  getLongUrl,
  createUrl,
  updateUrl,
  unlockUrl,
  previewQr,
  deleteUrl,
  toggleUrlStatus,
} = await import("../db/apiUrls.js");

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe("apiUrls", () => {
  const originalFetch = globalThis.fetch;
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
    localStorage.setItem("token", "test-jwt");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    globalThis.localStorage = originalLocalStorage;
  });

  it("getUrls and getUrl map backend camelCase fields to snake_case with QR color fallbacks", async () => {
    globalThis.fetch = async (url) => {
      const payload = url.endsWith("/urls")
        ? [
            {
              id: 1,
              title: "Docs",
              originalUrl: "https://example.com/docs",
              shortUrl: "doc1",
              customUrl: "docs",
              qrCode: "data:image/png;base64,QR1",
              qrForegroundColor: null,
              qrBackgroundColor: null,
              expiresAt: "2030-01-01T00:00:00Z",
              isActive: true,
              clickCount: 4,
              maxClicks: 10,
              hasPassword: false,
              isExpired: false,
              createdAt: "2026-01-01T00:00:00Z",
            },
          ]
        : {
            id: 2,
            title: "Blog",
            originalUrl: "https://example.com/blog",
            shortUrl: "blg2",
            customUrl: null,
            qrCode: "data:image/png;base64,QR2",
            qrForegroundColor: "#4F46E5",
            qrBackgroundColor: "#F8FAFC",
            expiresAt: null,
            isActive: false,
            clickCount: 1,
            maxClicks: 1,
            hasPassword: true,
            isExpired: true,
            createdAt: "2026-01-02T00:00:00Z",
          };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    const list = await getUrls();
    assert.equal(list.length, 1);
    assert.deepEqual(list[0], {
      id: 1,
      title: "Docs",
      original_url: "https://example.com/docs",
      short_url: "doc1",
      custom_url: "docs",
      qr: "data:image/png;base64,QR1",
      qr_fg_color: "#0F172A",
      qr_bg_color: "#FFFFFF",
      expires_at: "2030-01-01T00:00:00Z",
      is_active: true,
      click_count: 4,
      max_clicks: 10,
      has_password: false,
      is_expired: false,
      created_at: "2026-01-01T00:00:00Z",
    });

    const single = await getUrl({ id: 2 });
    assert.equal(single.qr_fg_color, "#4F46E5");
    assert.equal(single.has_password, true);
    assert.equal(single.is_expired, true);
  });

  it("getLongUrl resolves public link metadata", async () => {
    let calledUrl;
    globalThis.fetch = async (url) => {
      calledUrl = url;
      return new Response(
        JSON.stringify({
          id: 9,
          originalUrl: "https://example.com/target",
          title: "Target",
          hasPassword: true,
          isExpired: false,
          isActive: true,
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    const resolved = await getLongUrl("my-code");
    assert.equal(calledUrl, "/api/urls/resolve/my-code");
    assert.deepEqual(resolved, {
      id: 9,
      original_url: "https://example.com/target",
      title: "Target",
      has_password: true,
      is_expired: false,
      is_active: true,
    });
  });

});
