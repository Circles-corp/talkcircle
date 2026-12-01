import { describe, expect, it } from "vitest";
import {
  checkEmail,
  checkInvite,
  checkNewPassword,
  checkUsername,
  normalizeInvite,
  normalizeUsername,
} from "./validation.ts";

describe("usernames", () => {
  it("accepts letters, every digit and underscores", () => {
    expect(checkUsername("ekaette_26")).toBeNull();
    expect(checkUsername("fan12345678")).toBeNull();
  });

  it("lowercases and trims before checking", () => {
    expect(normalizeUsername("  Ekaette_FC ")).toBe("ekaette_fc");
    expect(checkUsername("Ekaette_FC")).toBeNull();
  });

  it("rejects spaces, emails and names outside 3-20 characters", () => {
    expect(checkUsername("ekaette fc")).not.toBeNull();
    expect(checkUsername("graymatter@gmail.com")).not.toBeNull();
    expect(checkUsername("ek")).not.toBeNull();
    expect(checkUsername("a".repeat(21))).not.toBeNull();
  });
});

describe("invite codes", () => {
  it("uppercases and trims a pasted code", () => {
    expect(normalizeInvite(" pinned26 ")).toBe("PINNED26");
    expect(checkInvite(" pinned26 ", true)).toBeNull();
  });

  it("is required only in invite mode", () => {
    expect(checkInvite("", true)).not.toBeNull();
    expect(checkInvite("", false)).toBeNull();
  });

  it("rejects codes with symbols", () => {
    expect(checkInvite("PASTE_CODE", true)).not.toBeNull();
  });
});

describe("emails", () => {
  it("accepts a normal address and rejects a broken one", () => {
    expect(checkEmail("Fan@Example.com ")).toBeNull();
    expect(checkEmail("ekaette@")).not.toBeNull();
    expect(checkEmail("")).not.toBeNull();
  });
});

describe("new passwords", () => {
  it("needs at least 8 characters", () => {
    expect(checkNewPassword("short")).not.toBeNull();
    expect(checkNewPassword("matchday26")).toBeNull();
  });

  it("counts bytes, not characters, against the 72-byte limit", () => {
    expect(checkNewPassword("⚽".repeat(24))).toBeNull();
    expect(checkNewPassword("⚽".repeat(25))).not.toBeNull();
  });
});
