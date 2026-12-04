import { describe, expect, it } from "vitest";
import { shouldUseMocks } from "./mockMode.ts";

describe("shouldUseMocks", () => {
  it("uses mocks in development when the setting is missing", () => {
    expect(shouldUseMocks(undefined, true)).toBe(true);
  });

  it("skips mocks in a production build when the setting is missing", () => {
    expect(shouldUseMocks(undefined, false)).toBe(false);
  });

  it("turns mocks off in development when the setting is false", () => {
    expect(shouldUseMocks("false", true)).toBe(false);
  });

  it("turns mocks on in a production build when the setting is true", () => {
    expect(shouldUseMocks("true", false)).toBe(true);
  });

  it("ignores capital letters and spaces", () => {
    expect(shouldUseMocks(" FALSE ", true)).toBe(false);
    expect(shouldUseMocks("True", false)).toBe(true);
  });

  it("falls back to the default for any other value", () => {
    expect(shouldUseMocks("yes", true)).toBe(true);
    expect(shouldUseMocks("", false)).toBe(false);
  });
});
