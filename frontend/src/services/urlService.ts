import {apiClient} from "./apiClient";
import type {
  CreateUrlInput,
  QrPreviewParams,
  ShortUrl,
  ToggleUrlStatusInput,
  UnlockUrlInput,
  UnlockUrlResponse,
  UpdateUrlInput,
} from "@/types/url";

function normalizeUrl(url: ShortUrl): ShortUrl {
  return {
    ...url,
    qrForegroundColor: url.qrForegroundColor || "#0F172A",
    qrBackgroundColor: url.qrBackgroundColor || "#FFFFFF",
  };
}

export async function getUserUrls(): Promise<ShortUrl[]> {
  const urls = await apiClient<ShortUrl[]>("/urls", {method: "GET"});
  return (urls || []).map(normalizeUrl);
}

export async function getUrlById(id: number | string): Promise<ShortUrl> {
  const url = await apiClient<ShortUrl>(`/urls/${id}`, {method: "GET"});
  return normalizeUrl(url);
}

export async function resolveShortCode(code: string): Promise<ShortUrl> {
  const url = await apiClient<ShortUrl>(`/urls/resolve/${encodeURIComponent(code)}`, {
    method: "GET",
    cache: "no-store",
  });
  return normalizeUrl(url);
}

export async function createUrl(input: CreateUrlInput): Promise<ShortUrl> {
  const created = await apiClient<ShortUrl>("/urls", {
    method: "POST",
    body: {
      title: input.title.trim(),
      originalUrl: input.originalUrl.trim(),
      customUrl: input.customUrl?.trim() || null,
      expiresAt: input.expiresAt || null,
      password: input.password || null,
      maxClicks: input.maxClicks ?? null,
      qrForegroundColor: input.qrForegroundColor || "#0F172A",
      qrBackgroundColor: input.qrBackgroundColor || "#FFFFFF",
    },
  });
  return normalizeUrl(created);
}

export async function updateUrl(input: UpdateUrlInput): Promise<ShortUrl> {
  const body: Record<string, unknown> = {};

  if (input.title !== undefined) body.title = input.title;
  if (input.originalUrl !== undefined) body.originalUrl = input.originalUrl;

  if (input.clearExpiresAt) {
    body.clearExpiresAt = true;
  } else if (input.expiresAt !== undefined) {
    body.expiresAt = input.expiresAt || null;
  }

  if (input.clearMaxClicks) {
    body.clearMaxClicks = true;
  } else if (input.maxClicks !== undefined) {
    body.maxClicks = input.maxClicks;
  }

  if (input.qrForegroundColor !== undefined) {
    body.qrForegroundColor = input.qrForegroundColor || "#0F172A";
  }
  if (input.qrBackgroundColor !== undefined) {
    body.qrBackgroundColor = input.qrBackgroundColor || "#FFFFFF";
  }

  const updated = await apiClient<ShortUrl>(`/urls/${input.id}`, {
    method: "PUT",
    body,
  });
  return normalizeUrl(updated);
}

export async function unlockProtectedUrl(input: UnlockUrlInput): Promise<UnlockUrlResponse> {
  return await apiClient<UnlockUrlResponse>(
    `/urls/unlock/${encodeURIComponent(input.code)}`,
    {
      method: "POST",
      body: {password: input.password},
    }
  );
}

export async function previewQrCode(params: QrPreviewParams): Promise<string | undefined> {
  const query = new URLSearchParams({
    text: params.text || "https://example.com",
    fgColor: params.fgColor || "#0F172A",
    bgColor: params.bgColor || "#FFFFFF",
  });

  if (params.size !== undefined) {
    query.set("size", String(params.size));
  }
  if (params.ecc) {
    query.set("ecc", params.ecc);
  }

  const response = await apiClient<{qrCode?: string}>(`/urls/preview-qr?${query.toString()}`, {
    method: "GET",
  });
  return response?.qrCode;
}

export async function deleteUrl(id: number): Promise<number> {
  await apiClient<void>(`/urls/${id}`, {method: "DELETE"});
  return id;
}

export async function toggleUrlStatus(input: ToggleUrlStatusInput): Promise<ShortUrl> {
  const updated = await apiClient<ShortUrl>(
    `/urls/${input.id}/status?isActive=${input.isActive}`,
    {method: "PUT"}
  );
  return normalizeUrl(updated);
}
