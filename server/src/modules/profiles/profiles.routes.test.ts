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

describe("GET /api/v1/users/:username", () => {
  it("shows a profile without the email address", async () => {
    await signUp("adafan");
    const viewer = await signUp("viewer");

    const response = await request(app)
      .get("/api/v1/users/adafan")
      .set("Authorization", `Bearer ${viewer}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      profile: {
        username: "adafan",
        displayName: "adafan fan",
        bio: "",
        followerCount: 0,
        followingCount: 0,
        status: "",
        isFollowing: false,
      },
    });
    expect(JSON.stringify(response.body)).not.toContain("@example.com");
  });

  it("finds a username typed in capitals", async () => {
    await signUp("adafan");
    const viewer = await signUp("viewer");

    const response = await request(app)
      .get("/api/v1/users/AdaFan")
      .set("Authorization", `Bearer ${viewer}`);

    expect(response.status).toBe(200);
  });

  it("answers 404 for a username nobody has", async () => {
    const viewer = await signUp("viewer");

    const response = await request(app)
      .get("/api/v1/users/nobody_here")
      .set("Authorization", `Bearer ${viewer}`);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("rejects a username with characters that can't exist", async () => {
    const viewer = await signUp("viewer");

    const response = await request(app)
      .get("/api/v1/users/a!b")
      .set("Authorization", `Bearer ${viewer}`);

    expect(response.status).toBe(400);
  });

  it("needs a logged-in user", async () => {
    await signUp("adafan");

    const response = await request(app).get("/api/v1/users/adafan");

    expect(response.status).toBe(401);
  });
});

describe("PATCH /api/v1/users/me", () => {
  it("changes the display name and bio, trimmed", async () => {
    const token = await signUp("adafan");

    const response = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ displayName: "  Ada  ", bio: "Super Eagles for life" });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      user: { displayName: "Ada", bio: "Super Eagles for life" },
    });

    const profile = await request(app)
      .get("/api/v1/users/adafan")
      .set("Authorization", `Bearer ${token}`);
    expect(profile.body).toMatchObject({
      profile: { displayName: "Ada", bio: "Super Eagles for life" },
    });
  });

  it("changes only the bio when only the bio is sent", async () => {
    const token = await signUp("adafan");

    const response = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ bio: "Books and football" });

    expect(response.body).toMatchObject({
      user: { displayName: "adafan fan", bio: "Books and football" },
    });
  });

  it("sets a status, shows it on the profile, and clears it", async () => {
    const token = await signUp("adafan");

    const set = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "  Watching Nigeria vs Ghana  " });
    expect(set.status).toBe(200);
    expect(set.body).toMatchObject({
      user: { status: "Watching Nigeria vs Ghana" },
    });

    const profile = await request(app)
      .get("/api/v1/users/adafan")
      .set("Authorization", `Bearer ${token}`);
    expect(profile.body).toMatchObject({
      profile: { status: "Watching Nigeria vs Ghana" },
    });

    const cleared = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "" });
    expect(cleared.body).toMatchObject({ user: { status: "" } });
  });

  it("refuses a status over 60 characters", async () => {
    const token = await signUp("adafan");

    const response = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "a".repeat(61) });

    expect(response.status).toBe(400);
  });

  it("refuses an empty change", async () => {
    const token = await signUp("adafan");

    const response = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: "BAD_REQUEST" } });
  });

  it("refuses a blank display name and a bio over 160 characters", async () => {
    const token = await signUp("adafan");

    const blankName = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ displayName: "   " });
    const longBio = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ bio: "a".repeat(161) });

    expect(blankName.status).toBe(400);
    expect(longBio.status).toBe(400);
  });

  it("refuses fields that can't be changed here", async () => {
    const token = await signUp("adafan");

    const response = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ username: "takeover", followerCount: 9999 });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("needs a logged-in user", async () => {
    const response = await request(app)
      .patch("/api/v1/users/me")
      .send({ bio: "hello" });

    expect(response.status).toBe(401);
  });
});
