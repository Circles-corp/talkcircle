import { describe, expect, it } from "vitest";
import { AVATAR_COLOURS, avatarLookFor, hashSeed } from "./avatarLook.ts";

const backgroundClass = AVATAR_COLOURS.map((colour) => colour.backgroundClass);

describe("avatarLookFor", () => {
  it("gives the same look to the same seed every time", () => {
    expect(avatarLookFor("665f1c2a9b1e4a0012ab34cd")).toEqual(
      avatarLookFor("665f1c2a9b1e4a0012ab34cd"),
    );
  });

  it("always picks one of the 8 Tagin avatar colous", () => {
    for (const seed of [
      "",
      "a",
      "\u{1F600}\u{1F525}",
      "user.name",
      "x".repeat(5000),
    ]) {
      const look = avatarLookFor(seed);
      expect(backgroundClass).toContain(look.backgroundClass);
      expect(look.figureClass).toBe(`${look.backgroundClass}-figure`);
    }
  });

  it("spreads many users across every colour and both directions", () => {
    const seenColours = new Set<string>();
    const seenDirections = new Set<boolean>();
    for (let index = 0; index < 500; index += 1) {
      const look = avatarLookFor(`user-${String(index)}`);
      seenColours.add(look.backgroundClass);
      seenDirections.add(look.mirrored);
    }
    expect(seenColours.size).toBe(AVATAR_COLOURS.length);
    expect(seenDirections.size).toBe(2);
  });
});

describe("hashSeed", () => {
  it("returns a whole umber that is never negative", () => {
    for (const seed of ["", "tagin", "\u00ff\u00ff\u00ff", "z".repeat(1000)]) {
      const hash = hashSeed(seed);
      expect(Number.isInteger(hash)).toBe(true);
      expect(hash).toBeGreaterThanOrEqual(0);
    }
  });
});
