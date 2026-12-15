import { describe, expect, it } from "vitest";
import { parseAuthUser, parsePublicUser } from "./isAuthResponse.ts";

const USER = {
  id: "user-demo",
  username: "demo",
  email: "demo@example.com",
  displayName: "Demo Fan",
  bio: "",
  status: "Matchday",
  followerCount: 1,
  followingCount: 2,
  createdAt: "2026-11-01T09:00:00.000Z",
};

function withoutKey(key: string): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...USER };
  delete copy[key];
  return copy;
}

describe("parsePublicUser", () => {
  it("keeps a complete user as it is", () => {
    expect(parsePublicUser(USER)).toEqual(USER);
  });

  it("gives an empty status to a user from an older server", () => {
    expect(parsePublicUser(withoutKey("status"))).toEqual({
      ...USER,
      status: "",
    });
  });

  it("refuses a status that is not text", () => {
    expect(parsePublicUser({ ...USER, status: 5 })).toBeNull();
  });

  it("refuses a user with a missing field", () => {
    expect(parsePublicUser(withoutKey("email"))).toBeNull();
  });

  it("refuses a count that is not a number", () => {
    expect(parsePublicUser({ ...USER, followerCount: "1" })).toBeNull();
  });

  it("drops fields the client does not know", () => {
    expect(parsePublicUser({ ...USER, passwordHash: "x" })).toEqual(USER);
  });
});

describe("parseAuthUser", () => {
  it("reads the user out of a { user } body", () => {
    expect(parseAuthUser({ user: USER })).toEqual(USER);
  });

  it("refuses a body without a user", () => {
    expect(parseAuthUser(null)).toBeNull();
    expect(parseAuthUser({ token: "abc" })).toBeNull();
  });
});
