import type { RequestHandler } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  insertUser,
  resetFakeStores,
  seedFakeCircle,
} from "../../test/fakeStores.js";
import { SESSION_COOKIE_NAME, signSessionToken } from "../auth/index.js";
import type { CircleItem, PublicCircle } from "./circle.types.js";

vi.mock("../users/user.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../users/user.repository.js")>();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    findUserById: fakes.findUserById,
    findCredentialsByEmail: fakes.findCredentialsByEmail,
    insertUser: fakes.insertUser,
  };
});

vi.mock("./circle.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("./circle.repository.js")>();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    findCircles: fakes.findFakeCircles,
    findCircleBySlug: fakes.findFakeCircleBySlug,
    findCircleById: fakes.findFakeCircleById,
    incrementMemberCount: fakes.incrementFakeMemberCount,
    decrementMemberCount: fakes.decrementFakeMemberCount,
  };
});

vi.mock("./membership.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("./membership.repository.js")>();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    isUserMember: fakes.isFakeUserMember,
    findUserCircleIds: fakes.findFakeUserCircleIds,
    insertMembership: fakes.insertFakeMembership,
    deleteMembership: fakes.deleteFakeMembership,
  };
});

vi.mock("../../shared/middleware/rateLimit.js", () => {
  const passThrough: RequestHandler = (_req, _res, next) => {
    next();
  };
  return { apiLimiter: passThrough, authLimiter: passThrough };
});

const { app } = await import("../../app.js");

interface CirclesResponseBody {
  items: PublicCircle[];
}

interface CircleResponseBody {
  circle: PublicCircle;
}

interface ErrorResponseBody {
  error: {
    code: string;
    message: string;
  };
}

const PREMIER_LEAGUE: CircleItem = {
  id: "674000000000000000000001",
  name: "Premier League",
  slug: "premier-league",
  category: "football",
  description: "English top-flight football discussion.",
  memberCount: 10,
  createdAt: new Date().toISOString(),
};

const NOLLYWOOD: CircleItem = {
  id: "674000000000000000000002",
  name: "Nollywood",
  slug: "nollywood",
  category: "movies",
  description: "Nigerian film cinema and releases.",
  memberCount: 25,
  createdAt: new Date().toISOString(),
};

let authCookie = "";

beforeEach(async () => {
  resetFakeStores();
  seedFakeCircle(PREMIER_LEAGUE);
  seedFakeCircle(NOLLYWOOD);

  const testUser = await insertUser({
    username: "circlefan",
    email: "circlefan@example.com",
    displayName: "Circle Fan",
    passwordHash: "fake-hash",
  });

  authCookie = `${SESSION_COOKIE_NAME}=${signSessionToken(testUser.id)}`;
});

describe("GET /api/v1/circles", () => {
  it("rejects unauthenticated requests with 401", async () => {
    const response = await request(app).get("/api/v1/circles");
    expect(response.status).toBe(401);
    expect(response.body as ErrorResponseBody).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });
  });

  it("lists all circles for authenticated users with membership status", async () => {
    const response = await request(app)
      .get("/api/v1/circles")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    const body = response.body as CirclesResponseBody;
    expect(body).toHaveProperty("items");
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.items.length).toBe(2);

    for (const item of body.items) {
      expect(item.isMember).toBe(false);
      expect(typeof item.memberCount).toBe("number");
    }
  });
});

describe("GET /api/v1/circles/:slug", () => {
  it("rejects unauthenticated requests with 401", async () => {
    const response = await request(app).get("/api/v1/circles/premier-league");
    expect(response.status).toBe(401);
  });

  it("returns circle details for a valid slug", async () => {
    const response = await request(app)
      .get("/api/v1/circles/premier-league")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    const body = response.body as CircleResponseBody;
    expect(body).toHaveProperty("circle");
    expect(body.circle.slug).toBe("premier-league");
    expect(body.circle.name).toBe("Premier League");
    expect(body.circle.isMember).toBe(false);
  });

  it("returns 404 for an unknown circle slug", async () => {
    const response = await request(app)
      .get("/api/v1/circles/unknown-circle")
      .set("Cookie", authCookie);

    expect(response.status).toBe(404);
    expect(response.body as ErrorResponseBody).toEqual({
      error: {
        code: "CIRCLE_NOT_FOUND",
        message: "Circle not found.",
      },
    });
  });

  it("returns 400 for a malformed circle slug", async () => {
    const response = await request(app)
      .get("/api/v1/circles/bad--slug")
      .set("Cookie", authCookie);

    expect(response.status).toBe(400);
    const body = response.body as ErrorResponseBody;
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("POST /api/v1/circles/:slug/join", () => {
  it("rejects unauthenticated join requests with 401", async () => {
    const response = await request(app).post(
      "/api/v1/circles/premier-league/join",
    );
    expect(response.status).toBe(401);
  });

  it("joins a circle and increments member count", async () => {
    const response = await request(app)
      .post("/api/v1/circles/premier-league/join")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    const body = response.body as CircleResponseBody;
    expect(body.circle.isMember).toBe(true);
    expect(body.circle.memberCount).toBe(11);

    const listRes = await request(app)
      .get("/api/v1/circles")
      .set("Cookie", authCookie);
    const listBody = listRes.body as CirclesResponseBody;
    const item = listBody.items.find((c) => c.slug === "premier-league");
    expect(item?.isMember).toBe(true);
  });

  it("is idempotent when joining an already joined circle", async () => {
    await request(app)
      .post("/api/v1/circles/premier-league/join")
      .set("Cookie", authCookie);

    const secondResponse = await request(app)
      .post("/api/v1/circles/premier-league/join")
      .set("Cookie", authCookie);

    expect(secondResponse.status).toBe(200);
    const body = secondResponse.body as CircleResponseBody;
    expect(body.circle.isMember).toBe(true);
    expect(body.circle.memberCount).toBe(11);
  });

  it("returns 404 when attempting to join a non-existent circle", async () => {
    const response = await request(app)
      .post("/api/v1/circles/does-not-exist/join")
      .set("Cookie", authCookie);

    expect(response.status).toBe(404);
    const body = response.body as ErrorResponseBody;
    expect(body.error.code).toBe("CIRCLE_NOT_FOUND");
  });
});

describe("DELETE /api/v1/circles/:slug/join", () => {
  it("rejects unauthenticated leave requests with 401", async () => {
    const response = await request(app).delete(
      "/api/v1/circles/premier-league/join",
    );
    expect(response.status).toBe(401);
  });

  it("leaves a circle and decrements member count", async () => {
    await request(app)
      .post("/api/v1/circles/premier-league/join")
      .set("Cookie", authCookie);

    const response = await request(app)
      .delete("/api/v1/circles/premier-league/join")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    const body = response.body as CircleResponseBody;
    expect(body.circle.isMember).toBe(false);
    expect(body.circle.memberCount).toBe(10);
  });

  it("is idempotent when leaving a circle that is not joined", async () => {
    const response = await request(app)
      .delete("/api/v1/circles/premier-league/join")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    const body = response.body as CircleResponseBody;
    expect(body.circle.isMember).toBe(false);
    expect(body.circle.memberCount).toBe(10);
  });

  it("returns 404 when attempting to leave a non-existent circle", async () => {
    const response = await request(app)
      .delete("/api/v1/circles/does-not-exist/join")
      .set("Cookie", authCookie);

    expect(response.status).toBe(404);
    const body = response.body as ErrorResponseBody;
    expect(body.error.code).toBe("CIRCLE_NOT_FOUND");
  });
});
