import { describe, expect, it } from "vitest";
import { buildAllowedOrigins } from "./corsOrigins.js";

describe("buildAllowedOrigins", () => {
  it("allows the web client and both app origins", () => {
    expect(buildAllowedOrigins("https://web.example")).toEqual([
      "https://web.example",
      "capacitor://localhost",
      "https://localhost",
    ]);
  });

  it("drops a trailing slash or path from the web origin", () => {
    expect(buildAllowedOrigins("http://localhost:5173/")[0]).toBe(
      "http://localhost:5173",
    );
    expect(buildAllowedOrigins("https://web.example/welcome")[0]).toBe(
      "https://web.example",
    );
  });

  it("lists each origin once", () => {
    expect(buildAllowedOrigins("https://localhost")).toEqual([
      "https://localhost",
      "capacitor://localhost",
    ]);
  });
});
