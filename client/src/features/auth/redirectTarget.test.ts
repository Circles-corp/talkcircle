import { describe, expect, it } from "vitest";
import { readFromPath } from "./redirectTarget.ts";

describe("readFromPath", () => {
  it("returns a path inside the app", () => {
    expect(readFromPath({ from: "/c/npfl?sort=new" })).toBe("/c/npfl?sort=new");
  });

  it("blocks links that leave the app", () => {
    expect(readFromPath({ from: "https://evil.example" })).toBeNull();
    expect(readFromPath({ from: "//evil.example" })).toBeNull();
  });

  it("ignores missing or malformed state", () => {
    expect(readFromPath(undefined)).toBeNull();
    expect(readFromPath({ from: 42 })).toBeNull();
    expect(readFromPath("not an object")).toBeNull();
  });
});
