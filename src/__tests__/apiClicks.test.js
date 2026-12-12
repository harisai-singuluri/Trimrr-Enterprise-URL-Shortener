import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./vite-env-loader.mjs", import.meta.url);

const { getClicksForUrls, getClicksForUrl, storeClicks } = await import("../db/apiClicks.js");

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe("apiClicks", () => {
  const originalFetch = globalThis.fetch;
  const originalLocalStorage = globalThis.localStorage;
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;

  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
    localStorage.setItem("token", "jwt-clicks");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    globalThis.localStorage = originalLocalStorage;
    if (originalWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
    if (originalDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = originalDocument;
    }
  });

  it("getClicksForUrls returns [] immediately when urlIds is empty or null without calling fetch", async () => {
    let fetchCalled = false;
    globalThis.fetch = async () => {
      fetchCalled = true;
      return new Response("[]", { status: 200 });
    };

    assert.deepEqual(await getClicksForUrls([]), []);
    assert.deepEqual(await getClicksForUrls(null), []);
    assert.equal(fetchCalled, false);
  });

  it("getClicksForUrls and getClicksForUrl query endpoints and map snake_case click rows", async () => {
    const calledUrls = [];
    globalThis.fetch = async (url) => {
      calledUrls.push(url);
      return new Response(
        JSON.stringify([
          {
            id: 100,
            urlId: 5,
            city: "Bengaluru",
            country: "IN",
            device: "desktop",
            browser: "Chrome",
            os: "macOS",
            referrer: "Direct",
            createdAt: "2026-12-12T09:00:00Z",
          },
        ]),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    const batch = await getClicksForUrls([5, 6]);
    assert.equal(calledUrls[0], "/api/clicks/urls?ids=5,6");
    assert.deepEqual(batch, [
      {
        id: 100,
        url_id: 5,
        city: "Bengaluru",
        country: "IN",
        device: "desktop",
        browser: "Chrome",
        os: "macOS",
        referrer: "Direct",
        created_at: "2026-12-12T09:00:00Z",
      },
    ]);

    const single = await getClicksForUrl(5);
    assert.equal(calledUrls[1], "/api/clicks/url/5");
    assert.equal(single.length, 1);
    assert.equal(single[0].url_id, 5);
  });

  it("storeClicks logs click payload with keepalive and normalizes destination redirect URL", async () => {
    globalThis.window = { innerWidth: 1280, location: { href: "" } };
    globalThis.document = { referrer: "https://google.com" };

    let capturedBody;
    let capturedKeepalive;
    globalThis.fetch = async (url, options) => {
      assert.equal(url, "/api/clicks");
      assert.equal(options.method, "POST");
      capturedKeepalive = options.keepalive;
      capturedBody = JSON.parse(options.body);
      return new Response(null, { status: 204 });
    };

    await storeClicks({ id: 42, originalUrl: "example.com/landing" });

    assert.equal(capturedKeepalive, true);
    assert.equal(globalThis.window.location.href, "https://example.com/landing");
    assert.equal(capturedBody.urlId, 42);
    assert.equal(capturedBody.device, "desktop");
    assert.equal(capturedBody.referrer, "https://google.com");
  });

  it("storeClicks rejects without redirecting when the click limit has been reached", async () => {
    globalThis.window = { innerWidth: 390, location: { href: "https://trimrr.app/burner5" } };
    globalThis.document = { referrer: "" };

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Maximum click limit reached" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });

    await assert.rejects(
      () => storeClicks({ id: 99, originalUrl: "https://example.com/secret" }),
      /Maximum click limit reached/
    );

    assert.equal(globalThis.window.location.href, "https://trimrr.app/burner5");
  });
});
