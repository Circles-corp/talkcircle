import { describe, expect, it } from "vitest";
import {
  circleListQuerySchema,
  circleSlugParamsSchema,
} from "./circles.schemas.js";

describe("circleSlugParamsSchema", () => {
  it("accepts valid circle slugs", () => {
    const validSlugs = [
      "premier-league",
      "marvel-dc",
      "nollywood",
      "african-literature",
      "super-eagles",
      "sci-fi",
      "la-liga",
    ];

    for (const slug of validSlugs) {
      const result = circleSlugParamsSchema.safeParse({ slug });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.slug).toBe(slug);
      }
    }
  });

  it("trims and lowercases uppercase input", () => {
    const result = circleSlugParamsSchema.safeParse({
      slug: "  PREMIER-LEAGUE  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.slug).toBe("premier-league");
    }
  });

  it("rejects invalid slug formats", () => {
    const invalidSlugs = [
      "",
      "a",
      "-leading-hyphen",
      "trailing-hyphen-",
      "consecutive--hyphens",
      "has spaces",
      "special$characters",
      "../path/traversal",
      "<script>alert(1)</script>",
    ];

    for (const slug of invalidSlugs) {
      const result = circleSlugParamsSchema.safeParse({ slug });
      expect(result.success).toBe(false);
    }
  });
});

describe("circleListQuerySchema", () => {
  it("accepts valid categories and empty queries", () => {
    expect(circleListQuerySchema.safeParse({}).success).toBe(true);
    expect(
      circleListQuerySchema.safeParse({ category: "football" }).success,
    ).toBe(true);
    expect(circleListQuerySchema.safeParse({ category: "movies" }).success).toBe(
      true,
    );
    expect(circleListQuerySchema.safeParse({ category: "books" }).success).toBe(
      true,
    );
  });

  it("rejects unknown categories", () => {
    const result = circleListQuerySchema.safeParse({ category: "gaming" });
    expect(result.success).toBe(false);
  });
});
