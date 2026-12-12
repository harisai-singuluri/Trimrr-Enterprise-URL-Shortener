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

  it("getLongUrl resolves public link metadata with no-store caching", async () => {
    let calledUrl;
    let calledOptions;
    globalThis.fetch = async (url, options) => {
      calledUrl = url;
      calledOptions = options;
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
    assert.equal(calledOptions.cache, "no-store");
    assert.deepEqual(resolved, {
      id: 9,
      original_url: "https://example.com/target",
      title: "Target",
      has_password: true,
      is_expired: false,
      is_active: true,
    });
  });

  it("createUrl sends normalized payload and returns single-element mapped array", async () => {
    let sentBody;
    globalThis.fetch = async (_url, options) => {
      sentBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          id: 15,
          title: "Launch",
          originalUrl: "https://trimrr.io",
          shortUrl: "lnch15",
          customUrl: null,
          qrCode: "data:image/png;base64,X",
          qrForegroundColor: "#0F172A",
          qrBackgroundColor: "#FFFFFF",
          expiresAt: null,
          isActive: true,
          clickCount: 0,
          maxClicks: 50,
          hasPassword: false,
          isExpired: false,
          createdAt: "2026-12-12T10:00:00Z",
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    const result = await createUrl({
      title: "Launch",
      longUrl: "https://trimrr.io",
      customUrl: "",
      expiresAt: "",
      password: "",
      maxClicks: "50",
    });

    assert.deepEqual(sentBody, {
      title: "Launch",
      originalUrl: "https://trimrr.io",
      customUrl: null,
      expiresAt: null,
      password: null,
      maxClicks: 50,
      qrForegroundColor: "#0F172A",
      qrBackgroundColor: "#FFFFFF",
    });
    assert.equal(result.length, 1);
    assert.equal(result[0].short_url, "lnch15");
    assert.equal(result[0].max_clicks, 50);
  });

  it("updateUrl includes only defined fields and handles clearExpiresAt/clearMaxClicks", async () => {
    const requests = [];
    globalThis.fetch = async (url, options) => {
      requests.push({ url, method: options.method, body: JSON.parse(options.body) });
      return new Response(
        JSON.stringify({
          id: 21,
          title: "Updated",
          originalUrl: "https://example.com",
          shortUrl: "u21",
          isActive: true,
          clickCount: 0,
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    await updateUrl({
      id: 21,
      title: "Updated",
      clearExpiresAt: true,
      clearMaxClicks: true,
      qrForegroundColor: "#111111",
    });

    assert.equal(requests[0].url, "/api/urls/21");
    assert.equal(requests[0].method, "PUT");
    assert.deepEqual(requests[0].body, {
      title: "Updated",
      clearExpiresAt: true,
      clearMaxClicks: true,
      qrForegroundColor: "#111111",
    });

    await updateUrl({ id: 21, maxClicks: "", expiresAt: "2030-05-01T12:00:00Z" });
    assert.deepEqual(requests[1].body, {
      expiresAt: "2030-05-01T12:00:00Z",
      maxClicks: null,
    });
  });

  it("unlockUrl, previewQr, deleteUrl, and toggleUrlStatus hit expected endpoints", async () => {
    const calls = [];
    globalThis.fetch = async (url, options) => {
      calls.push({ url, method: options.method, body: options.body });
      if (url.includes("/preview-qr")) {
        return new Response(JSON.stringify({ qrCode: "data:image/png;base64,PREV" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (options.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      if (url.includes("/status")) {
        return new Response(JSON.stringify({ id: 7, isActive: false }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ originalUrl: "https://unlocked.example" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };

    const unlocked = await unlockUrl({ code: "sec", password: "pw" });
    assert.equal(unlocked.originalUrl, "https://unlocked.example");
    assert.equal(calls[0].url, "/api/urls/unlock/sec");

    const qr = await previewQr({ text: "https://trimrr.io", fgColor: "#000000", bgColor: "#FFFFFF", size: 256, ecc: "H" });
    assert.equal(qr, "data:image/png;base64,PREV");
    assert.match(calls[1].url, /\/api\/urls\/preview-qr\?/);
    assert.match(calls[1].url, /size=256/);
    assert.match(calls[1].url, /ecc=H/);

    const deletedId = await deleteUrl(7);
    assert.equal(deletedId, 7);
    assert.equal(calls[2].method, "DELETE");

    const toggled = await toggleUrlStatus({ id: 7, isActive: false });
    assert.equal(calls[3].url, "/api/urls/7/status?isActive=false");
    assert.equal(toggled.is_active, false);
  });
});
