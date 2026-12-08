import { SecureStoragePlugin } from "capacitor-secure-storage-plugin";
import { isNativeApp } from "./platform.ts";

const TOKEN_KEY = "tagin_session_token";

let cachedToken: string | null = null;

export function getSessionToken(): string | null {
  return cachedToken;
}

export async function loadSessionToken(): Promise<void> {
  if (!isNativeApp()) {
    return;
  }
  try {
    const { value } = await SecureStoragePlugin.get({ key: TOKEN_KEY });
    cachedToken = value.length > 0 ? value : null;
  } catch {
    cachedToken = null;
  }
}

export async function saveSessionToken(token: string): Promise<void> {
  if (!isNativeApp()) {
    return;
  }
  cachedToken = token;
  try {
    await SecureStoragePlugin.set({ key: TOKEN_KEY, value: token });
  } catch (error: unknown) {
    console.error("The session could not be saved on this phone.", error);
  }
}

export async function clearSessionToken(): Promise<void> {
  cachedToken = null;
  if (!isNativeApp()) {
    return;
  }
  try {
    await SecureStoragePlugin.remove({ key: TOKEN_KEY });
  } catch {
    return;
  }
}
