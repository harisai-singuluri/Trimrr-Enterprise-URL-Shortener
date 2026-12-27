export interface ShortUrl {
  id: number;
  title: string;
  originalUrl: string;
  shortUrl: string;
  customUrl: string | null;
  qrCode: string | null;
  qrForegroundColor: string;
  qrBackgroundColor: string;
  expiresAt: string | null;
  isActive: boolean;
  clickCount: number;
  maxClicks: number | null;
  hasPassword: boolean;
  isExpired: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateUrlInput {
  title: string;
  originalUrl: string;
  customUrl?: string | null;
  expiresAt?: string | null;
  password?: string | null;
  maxClicks?: number | null;
  qrForegroundColor?: string;
  qrBackgroundColor?: string;
}

export interface UpdateUrlInput {
  id: number;
  title?: string;
  originalUrl?: string;
  expiresAt?: string | null;
  clearExpiresAt?: boolean;
  maxClicks?: number | null;
  clearMaxClicks?: boolean;
  qrForegroundColor?: string;
  qrBackgroundColor?: string;
}

export interface ToggleUrlStatusInput {
  id: number;
  isActive: boolean;
}

export interface UnlockUrlInput {
  code: string;
  password: string;
}

export interface UnlockUrlResponse {
  originalUrl: string;
  title: string;
  success: boolean;
}

export interface QrPreviewParams {
  text: string;
  fgColor?: string;
  bgColor?: string;
  size?: number;
  ecc?: "L" | "M" | "Q" | "H";
}
