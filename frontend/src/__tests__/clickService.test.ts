import {afterEach, describe, expect, it} from "vitest";
import {
  getClicksForUrl,
  getClicksForUrls,
  normalizeDestinationUrl,
  recordClickAndRedirect,
} from "@/services/clickService";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("clickService", () => {
  it("short-circuits getClicksForUrls when urlIds is empty", async () => {
    let called = false;
    globalThis.fetch = async () => {
      called = true;
      return new Response("[]", {status: 200});
    };

    expect(await getClicksForUrls([])).toEqual([]);
    expect(called).toBe(false);
  });

  it("fetches single and multi-url analytics rows cleanly", async () => {
    globalThis.fetch = async (url) =>
      new Response(
        JSON.stringify([{id: 1, urlId: 5, city: "Austin", country: "US", device: "mobile", browser: "Safari", os: "iOS", referrer: "Direct", createdAt: "2026-12-27T00:00:00Z"}]),
        {status: 200, headers: {"content-type": "application/json", "x-url": String(url)}}
      );

    expect(await getClicksForUrls([5, 6])).toHaveLength(1);
    expect(await getClicksForUrl(5)).toHaveLength(1);
  });

  it("normalizes destination URLs without double-prefixing", () => {
    expect(normalizeDestinationUrl("example.com/path")).toBe("https://example.com/path");
    expect(normalizeDestinationUrl("http://example.com")).toBe("http://example.com");
  });

  it("records click with keepalive before redirecting and aborts redirect if server rejects burner limit", async () => {
    const windowMock = {innerWidth: 1280, location: {href: ""}};
    Object.defineProperty(globalThis, "window", {value: windowMock, configurable: true});

    let keepaliveUsed: boolean | undefined;
    globalThis.fetch = async (_url, init) => {
      keepaliveUsed = init?.keepalive;
      return new Response(null, {status: 200});
    };

    await recordClickAndRedirect({urlId: 42, originalUrl: "example.com/offer"});
    expect(keepaliveUsed).toBe(true);
    expect(windowMock.location.href).toBe("https://example.com/offer");

    windowMock.location.href = "https://trimrr.app/burner5";
    globalThis.fetch = async () =>
      new Response(JSON.stringify({message: "Maximum click limit reached"}), {
        status: 400,
        headers: {"content-type": "application/json"},
      });

    await expect(
      recordClickAndRedirect({urlId: 42, originalUrl: "https://example.com/offer"})
    ).rejects.toThrow("Maximum click limit reached");
    expect(windowMock.location.href).toBe("https://trimrr.app/burner5");
  });
});
