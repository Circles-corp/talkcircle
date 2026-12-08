import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSessionToken,
  getSessionToken,
  loadSessionToken,
  saveSessionToken,
} from "./sessionToken.ts";

const storage = vi.hoisted(() => ({
  get: vi.fn<(options: { key: string }) => Promise<{ value: string }>>(),
  set: vi.fn<
    (options: { key: string; value: string }) => Promise<{ value: boolean }>
  >(),
  remove: vi.fn<(options: { key: string }) => Promise<{ value: boolean }>>(),
}));

const platform = vi.hoisted(() => ({ native: true }));

vi.mock("capacitor-secure-storage-plugin", () => ({
  SecureStoragePlugin: storage,
}));

vi.mock("./platform.ts", () => ({
  isNativeApp: () => platform.native,
}));

describe("session token", () => {
  beforeEach(async () => {
    platform.native = true;
    storage.remove.mockResolvedValue({ value: true });
    await clearSessionToken();
    vi.clearAllMocks();
  });

  it("loads a token saved on the phone", async () => {
    storage.get.mockResolvedValue({ value: "abc" });
    await loadSessionToken();
    expect(getSessionToken()).toBe("abc");
    expect(storage.get).toHaveBeenCalledWith({ key: "tagin_session_token" });
  });

  it("treats a missing token as logged out", async () => {
    storage.get.mockRejectedValue(new Error("Item does not exist"));
    await loadSessionToken();
    expect(getSessionToken()).toBeNull();
  });

  it("saves a token and clears it even when the phone refuses", async () => {
    storage.set.mockResolvedValue({ value: true });
    await saveSessionToken("abc");
    expect(getSessionToken()).toBe("abc");
    expect(storage.set).toHaveBeenCalledWith({
      key: "tagin_session_token",
      value: "abc",
    });

    storage.remove.mockRejectedValue(new Error("Keychain busy"));
    await clearSessionToken();
    expect(getSessionToken()).toBeNull();
  });

  it("never touches phone storage on the web", async () => {
    platform.native = false;
    await loadSessionToken();
    await saveSessionToken("abc");
    expect(storage.get).not.toHaveBeenCalled();
    expect(storage.set).not.toHaveBeenCalled();
    expect(getSessionToken()).toBeNull();
  });
});
