export interface ClickRecord {
  id: number;
  urlId: number;
  city: string;
  country: string;
  device: string;
  browser: string;
  os: string;
  referrer: string;
  createdAt: string;
}

export interface RecordClickInput {
  urlId: number;
  originalUrl: string;
}

export interface ClickEventPayload {
  urlId: number;
  city: string;
  country: string;
  device: string;
  browser: string;
  os: string;
  referrer: string;
}
