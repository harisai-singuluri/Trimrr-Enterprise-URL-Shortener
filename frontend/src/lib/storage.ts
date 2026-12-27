const TOKEN_KEY = "token";
const USER_KEY = "user";

function getStorage(): Storage | null {
  return typeof globalThis.localStorage !== "undefined"
    ? globalThis.localStorage
    : null;
}

export function getAuthToken(): string | null {
  return getStorage()?.getItem(TOKEN_KEY) ?? null;
}

export function setAuthToken(token: string): void {
  getStorage()?.setItem(TOKEN_KEY, token);
}

export function setStoredUser(user: unknown): void {
  getStorage()?.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthStorage(): void {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(TOKEN_KEY);
  storage.removeItem(USER_KEY);
}
