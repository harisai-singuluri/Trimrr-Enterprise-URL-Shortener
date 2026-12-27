import {afterEach, describe, expect, it} from "vitest";
import {
  createUrl,
  deleteUrl,
  getUrlById,
  getUserUrls,
  previewQrCode,
  resolveShortCode,
  toggleUrlStatus,
  unlockProtectedUrl,
  updateUrl,
} from "@/services/urlService";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("urlService", () => {
  it("resolveShortCode uses cache: no-store for accurate live click cap enforcement", async () => {
    let seenUrl = "";
    let seenCache: RequestCache | undefined;

    globalThis.fetch = async (url, init) => {
      seenUrl = String(url);
      seenCache = init?.cache;
      return new Response(
        JSON.stringify({
          id: 9,
          title: "Launch",
          originalUrl: "https://example.com/launch",
          shortUrl: "lnch09",
          customUrl: null,
          qrCode: null,
          qrForegroundColor: "#0F172A",
          qrBackgroundColor: "#FFFFFF",
          expiresAt: null,
          isActive: true,
          clickCount: 4,
          maxClicks: 5,
          hasPassword: false,
          isExpired: false,
          createdAt: "2026-12-27T10:00:00Z",
        }),
        {status: 200, headers: {"content-type": "application/json"}}
      );
    };

    const resolved = await resolveShortCode("lnch09");
    expect(seenUrl).toBe("/api/urls/resolve/lnch09");
    expect(seenCache).toBe("no-store");
    expect(resolved.maxClicks).toBe(5);
    expect(resolved.clickCount).toBe(4);
  });

  it("createUrl, updateUrl, and list/detail endpoints map normalized fields", async () => {
    const requests: Array<{url: string; method?: string; body?: string}> = [];

    globalThis.fetch = async (url, init) => {
      requests.push({
        url: String(url),
        method: init?.method,
        body: typeof init?.body === "string" ? init.body : undefined,
      });

      const sample = {
        id: 21,
        title: "Docs",
        originalUrl: "https://example.com/docs",
        shortUrl: "doc21",
        customUrl: null,
        qrCode: "data:image/png;base64,ABC",
        qrForegroundColor: "",
        qrBackgroundColor: "",
        expiresAt: null,
        isActive: true,
        clickCount: 0,
        maxClicks: null,
        hasPassword: false,
        isExpired: false,
        createdAt: "2026-12-27T10:00:00Z",
      };

      return new Response(
        JSON.stringify(url === "/api/urls" && init?.method === "GET" ? [sample] : sample),
        {status: 200, headers: {"content-type": "application/json"}}
      );
    };

    const created = await createUrl({title: "  Docs ", originalUrl: "https://example.com/docs"});
    expect(created.qrForegroundColor).toBe("#0F172A");

    const updated = await updateUrl({id: 21, clearExpiresAt: true, clearMaxClicks: true});
    expect(updated.id).toBe(21);
    expect(JSON.parse(requests[1]?.body || "{}")).toEqual({
      clearExpiresAt: true,
      clearMaxClicks: true,
    });

    const list = await getUserUrls();
    expect(list).toHaveLength(1);

    const single = await getUrlById(21);
    expect(single.shortUrl).toBe("doc21");
  });

  it("unlockProtectedUrl, previewQrCode, toggleUrlStatus, and deleteUrl hit expected routes", async () => {
    const visited: string[] = [];
    globalThis.fetch = async (url) => {
      visited.push(String(url));
      if (String(url).includes("/preview-qr")) {
        return new Response(JSON.stringify({qrCode: "data:image/png;base64,PREV"}), {
          status: 200,
          headers: {"content-type": "application/json"},
        });
      }
      if (String(url).includes("/unlock/")) {
        return new Response(
          JSON.stringify({originalUrl: "https://secret.example", title: "Secret", success: true}),
          {status: 200, headers: {"content-type": "application/json"}}
        );
      }
      return new Response(JSON.stringify({id: 7, isActive: false}), {
        status: 200,
        headers: {"content-type": "application/json"},
      });
    };

    const unlocked = await unlockProtectedUrl({code: "sec7", password: "pass"});
    expect(unlocked.success).toBe(true);

    const qr = await previewQrCode({text: "https://trimrr.dev", size: 350, ecc: "H"});
    expect(qr).toBe("data:image/png;base64,PREV");

    const toggled = await toggleUrlStatus({id: 7, isActive: false});
    expect(toggled.isActive).toBe(false);

    await deleteUrl(7);
    expect(visited).toHaveLength(4);
  });
});
