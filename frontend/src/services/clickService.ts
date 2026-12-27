import {UAParser} from "ua-parser-js";
import {apiClient} from "./apiClient";
import type {ClickEventPayload, ClickRecord, RecordClickInput} from "@/types/click";

function buildClickPayload(urlId: number): ClickEventPayload {
  const parser = new UAParser();
  const parsed = parser.getResult();
  const viewportWidth =
    typeof window !== "undefined" ? window.innerWidth : 1024;
  const referrer =
    typeof document !== "undefined" && document.referrer
      ? document.referrer
      : "Direct";

  return {
    urlId,
    city: "Localhost",
    country: "Localhost",
    device: parsed.device?.type || (viewportWidth < 768 ? "mobile" : "desktop"),
    browser: parsed.browser?.name || "Unknown",
    os: parsed.os?.name || "Unknown",
    referrer,
  };
}

export async function getClicksForUrls(urlIds: number[]): Promise<ClickRecord[]> {
  if (!urlIds || urlIds.length === 0) {
    return [];
  }
  const clicks = await apiClient<ClickRecord[]>(
    `/clicks/urls?ids=${urlIds.join(",")}`,
    {method: "GET"}
  );
  return clicks || [];
}

export async function getClicksForUrl(urlId: number | string): Promise<ClickRecord[]> {
  const clicks = await apiClient<ClickRecord[]>(`/clicks/url/${urlId}`, {
    method: "GET",
  });
  return clicks || [];
}

export function normalizeDestinationUrl(destination: string): string {
  const trimmed = destination.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export async function recordClickAndRedirect(input: RecordClickInput): Promise<void> {
  // Wait for server-side atomic click claim before changing location so
  // mobile browsers do not abort tracking and capped links cannot over-redirect.
  await apiClient<void>("/clicks", {
    method: "POST",
    keepalive: true,
    body: buildClickPayload(input.urlId),
  });

  if (typeof window !== "undefined" && input.originalUrl) {
    window.location.href = normalizeDestinationUrl(input.originalUrl);
  }
}
