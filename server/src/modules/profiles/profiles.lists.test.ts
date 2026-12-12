import type { RequestHandler } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetFakeStores, seedInvite } from "../../test/fakeStores.js";

vi.mock("../../shared/config/env.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../../shared/config/env.js")>();
  return {
    env: Object.freeze({ ...original.env, REGISTRATION_MODE: "invite" }),
  };
});

vi.mock("../users/user.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../users/user.repository.js")>();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    findUserById: fakes.findUserById,
    findCredentialsByEmail: fakes.findCredentialsByEmail,
    findUserByUsername: fakes.findUserByUsername,
    insertUser: fakes.insertUser,
    updateUserProfile: fakes.updateUserProfile,
    changeFollowCounts: fakes.changeFollowCounts,
    findUserSummaries: fakes.findUserSummaries,
  };
});

vi.mock("./follow.repository.js", async () => {
  const fakes = await import("../../test/fakeStores.js");
  return {
    isFollowing: fakes.isFakeFollowing,
    insertFollow: fakes.insertFakeFollow,
    deleteFollow: fakes.deleteFakeFollow,
    findFollowPage: fakes.findFakeFollowPage,
  };
});

vi.mock("../invites/inviteCode.repository.js", async () => {
  const fakes = await import("../../test/fakeStores.js");
  return {
    claimInviteCode: fakes.claimInviteCode,
    releaseInviteCode: fakes.releaseInviteCode,
    createInviteCode: () => Promise.resolve(),
  };
});

vi.mock("../../shared/middleware/rateLimit.js", () => {
  const passThrough: RequestHandler = (_req, _res, next) => {
    next();
  };
  return { apiLimiter: passThrough, authLimiter: passThrough };
});

const { app } = await import("../../app.js");

async function signUp(username: string): Promise<string> {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .set("X-Client", "app")
    .send({
      inviteCode: "TAGIN001",
      username,
      email: `${username}@example.com`,
      password: "correct-horse-battery",
      displayName: `${username} fan`,
    });
  const body: unknown = response.body;
  if (
    typeof body !== "object" ||
    body === null ||
    !("token" in body) ||
    typeof body.token !== "string"
  ) {
    throw new Error(`Sign-up failed with status ${response.status}`);
  }
  return body.token;
}

beforeEach(() => {
  resetFakeStores();
  seedInvite("TAGIN001", 20, null);
});

interface ListBody {
  items: { id: string; username: string; displayName: string }[];
  nextCursor: string | null;
}

function isListBody(body: unknown): body is ListBody {
  return (
    typeof body === "object" &&
    body !== null &&
    "items" in body &&
    Array.isArray(body.items) &&
    "nextCursor" in body
  );
}

async function follow(token: string, username: string): Promise<void> {
  const response = await request(app)
    .post(`/api/v1/users/${username}/follow`)
    .set("Authorization", `Bearer ${token}`);
  if (response.status !== 200) {
    throw new Error(`Follow failed with status ${response.status}`);
  }
}

async function getList(
  token: string,
  path: string,
): Promise<{ status: number; body: ListBody | null }> {
  const response = await request(app)
    .get(`/api/v1/users/${path}`)
    .set("Authorization", `Bearer ${token}`);
  const body: unknown = response.body;
  return { status: response.status, body: isListBody(body) ? body : null };
}

function usernames(body: ListBody | null): string[] {
  return body === null ? [] : body.items.map((item) => item.username);
}

describe("GET /api/v1/users/:username/followers", () => {
  it("lists followers newest first", async () => {
    const ada = await signUp("adafan");
    const tobi = await signUp("tobi");
    const kemi = await signUp("kemi");
    await follow(tobi, "adafan");
    await follow(kemi, "adafan");

    const result = await getList(ada, "adafan/followers");

    expect(result.status).toBe(200);
    expect(usernames(result.body)).toEqual(["kemi", "tobi"]);
    expect(result.body?.nextCursor).toBeNull();
  });

  it("shows no email addresses", async () => {
    const ada = await signUp("adafan");
    const tobi = await signUp("tobi");
    await follow(tobi, "adafan");

    const response = await request(app)
      .get("/api/v1/users/adafan/followers")
      .set("Authorization", `Bearer ${ada}`);

    expect(JSON.stringify(response.body)).not.toContain("@example.com");
  });

  it("drops someone who unfollowed", async () => {
    const ada = await signUp("adafan");
    const tobi = await signUp("tobi");
    await follow(tobi, "adafan");
    await request(app)
      .delete("/api/v1/users/adafan/follow")
      .set("Authorization", `Bearer ${tobi}`);

    const result = await getList(ada, "adafan/followers");

    expect(usernames(result.body)).toEqual([]);
  });

  it("returns an empty list for someone with no followers", async () => {
    const ada = await signUp("adafan");

    const result = await getList(ada, "adafan/followers");

    expect(result.status).toBe(200);
    expect(result.body).toEqual({ items: [], nextCursor: null });
  });

  it("answers 404 for a username nobody has", async () => {
    const ada = await signUp("adafan");

    const result = await getList(ada, "nobody_here/followers");

    expect(result.status).toBe(404);
  });

  it("needs a logged-in user", async () => {
    await signUp("adafan");

    const response = await request(app).get("/api/v1/users/adafan/followers");

    expect(response.status).toBe(401);
  });
});

describe("GET /api/v1/users/:username/following", () => {
  it("lists who a user follows, newest first", async () => {
    const ada = await signUp("adafan");
    await signUp("tobi");
    await signUp("kemi");
    await follow(ada, "tobi");
    await follow(ada, "kemi");

    const result = await getList(ada, "adafan/following");

    expect(result.status).toBe(200);
    expect(usernames(result.body)).toEqual(["kemi", "tobi"]);
  });
});

describe("paging", () => {
  it("walks through the list one page at a time", async () => {
    const ada = await signUp("adafan");
    for (const name of ["fan_a", "fan_b", "fan_c", "fan_d", "fan_e"]) {
      const token = await signUp(name);
      await follow(token, "adafan");
    }

    const first = await getList(ada, "adafan/followers?limit=2");
    const firstCursor = first.body?.nextCursor ?? "";
    const second = await getList(
      ada,
      `adafan/followers?limit=2&cursor=${firstCursor}`,
    );
    const secondCursor = second.body?.nextCursor ?? "";
    const third = await getList(
      ada,
      `adafan/followers?limit=2&cursor=${secondCursor}`,
    );

    expect(usernames(first.body)).toEqual(["fan_e", "fan_d"]);
    expect(usernames(second.body)).toEqual(["fan_c", "fan_b"]);
    expect(usernames(third.body)).toEqual(["fan_a"]);
    expect(third.body?.nextCursor).toBeNull();
  });

  it("gives no next page when the list fits exactly", async () => {
    const ada = await signUp("adafan");
    for (const name of ["fan_a", "fan_b"]) {
      const token = await signUp(name);
      await follow(token, "adafan");
    }

    const result = await getList(ada, "adafan/followers?limit=2");

    expect(usernames(result.body)).toHaveLength(2);
    expect(result.body?.nextCursor).toBeNull();
  });

  it("refuses a limit outside 1 to 50", async () => {
    const ada = await signUp("adafan");

    const zero = await getList(ada, "adafan/followers?limit=0");
    const tooMany = await getList(ada, "adafan/followers?limit=51");
    const notANumber = await getList(ada, "adafan/followers?limit=lots");

    expect(zero.status).toBe(400);
    expect(tooMany.status).toBe(400);
    expect(notANumber.status).toBe(400);
  });

  it("refuses a cursor that isn't an id", async () => {
    const ada = await signUp("adafan");

    const result = await getList(ada, "adafan/followers?cursor=abc");

    expect(result.status).toBe(400);
  });
});
