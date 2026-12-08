import { describe, expect, it } from "vitest";
import { applyAppHeaders } from "./authHeaders.ts";

describe("applyAppHeaders", () => {
  it("adds nothing on the web", () => {
    const headers = applyAppHeaders(new Headers(), false, "abc");
    expect(headers.has("X-Client")).toBe(false);
    expect(headers.has("Authorization")).toBe(false);
  });

  it("marks requests from the app before log in", () => {
    const headers = applyAppHeaders(new Headers(), true, null);
    expect(headers.get("X-Client")).toBe("app");
    expect(headers.has("Authorization")).toBe(false);
  });

  it("sends the token from the app after log in", () => {
    const headers = applyAppHeaders(new Headers(), true, "abc");
    expect(headers.get("X-Client")).toBe("app");
    expect(headers.get("Authorization")).toBe("Bearer abc");
  });
});
