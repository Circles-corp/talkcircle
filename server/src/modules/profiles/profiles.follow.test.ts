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
  };
});

vi.mock("./follow.repository.js", async () => {
  const fakes = await import("../../test/fakeStores.js");
  return {
    isFollowing: fakes.isFakeFollowing,
    insertFollow: fakes.insertFakeFollow,
    deleteFollow: fakes.deleteFakeFollow,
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
  seedInvite("TAGIN001", 10, null);
});

function follow(token: string, username: string): request.Test {
  return request(app)
    .post(`/api/v1/users/${username}/follow`)
    .set("Authorization", `Bearer ${token}`);
}

function unfollow(token: string, username: string): request.Test {
  return request(app)
    .delete(`/api/v1/users/${username}/follow`)
    .set("Authorization", `Bearer ${token}`);
}

function viewProfile(token: string, username: string): request.Test {
  return request(app)
    .get(`/api/v1/users/${username}`)
    .set("Authorization", `Bearer ${token}`);
}

describe("POST /api/v1/users/:username/follow", () => {
  it("follows a user and updates both counts", async () => {
    const ada = await signUp("adafan");
    const tobi = await signUp("tobi");

    const response = await follow(ada, "tobi");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      profile: { username: "tobi", followerCount: 1, isFollowing: true },
    });
    const adaProfile = await viewProfile(tobi, "adafan");
    expect(adaProfile.body).toMatchObject({
      profile: { followingCount: 1, followerCount: 0, isFollowing: false },
    });
  });

  it("counts once when the same follow is sent twice", async () => {
    const ada = await signUp("adafan");
    await signUp("tobi");

    await follow(ada, "tobi");
    const second = await follow(ada, "tobi");

    expect(second.status).toBe(200);
    expect(second.body).toMatchObject({
      profile: { followerCount: 1, isFollowing: true },
    });
  });

  it("lets two people follow each other", async () => {
    const ada = await signUp("adafan");
    const tobi = await signUp("tobi");

    await follow(ada, "tobi");
    await follow(tobi, "adafan");

    const tobiSeenByAda = await viewProfile(ada, "tobi");
    const adaSeenByTobi = await viewProfile(tobi, "adafan");
    expect(tobiSeenByAda.body).toMatchObject({
      profile: { followerCount: 1, followingCount: 1, isFollowing: true },
    });
    expect(adaSeenByTobi.body).toMatchObject({
      profile: { followerCount: 1, followingCount: 1, isFollowing: true },
    });
  });

  it("refuses to follow yourself", async () => {
    const ada = await signUp("adafan");

    const response = await follow(ada, "adafan");

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      error: { code: "CANNOT_FOLLOW_SELF" },
    });
  });

  it("answers 404 for a username nobody has", async () => {
    const ada = await signUp("adafan");

    const response = await follow(ada, "nobody_here");

    expect(response.status).toBe(404);
  });

  it("needs a logged-in user", async () => {
    await signUp("tobi");

    const response = await request(app).post("/api/v1/users/tobi/follow");

    expect(response.status).toBe(401);
  });
});

describe("DELETE /api/v1/users/:username/follow", () => {
  it("unfollows and brings both counts back down", async () => {
    const ada = await signUp("adafan");
    const tobi = await signUp("tobi");
    await follow(ada, "tobi");

    const response = await unfollow(ada, "tobi");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      profile: { followerCount: 0, isFollowing: false },
    });
    const adaProfile = await viewProfile(tobi, "adafan");
    expect(adaProfile.body).toMatchObject({ profile: { followingCount: 0 } });
  });

  it("does nothing when you weren't following", async () => {
    const ada = await signUp("adafan");
    await signUp("tobi");

    const response = await unfollow(ada, "tobi");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      profile: { followerCount: 0, isFollowing: false },
    });
  });

  it("refuses to unfollow yourself", async () => {
    const ada = await signUp("adafan");

    const response = await unfollow(ada, "adafan");

    expect(response.status).toBe(400);
  });
});
