import type { RequestHandler } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fakePostCount,
  insertFakeMembership,
  insertUser,
  resetFakeStores,
  seedFakeCircle,
} from "../../test/fakeStores.js";
import { SESSION_COOKIE_NAME, signSessionToken } from "../auth/index.js";
import type { CircleItem } from "../circles/index.js";
import type { PostView } from "./post.types.js";

vi.mock("../users/user.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../users/user.repository.js")>();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    findUserById: fakes.findUserById,
    findCredentialsByEmail: fakes.findCredentialsByEmail,
    insertUser: fakes.insertUser,
    findUserSummaries: fakes.findUserSummaries,
  };
});

vi.mock("../circles/circle.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../circles/circle.repository.js")>();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    findCircleBySlug: fakes.findFakeCircleBySlug,
    findCircleById: fakes.findFakeCircleById,
  };
});

vi.mock("../circles/membership.repository.js", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("../circles/membership.repository.js")
    >();
  const fakes = await import("../../test/fakeStores.js");
  return {
    ...original,
    isUserMember: fakes.isFakeUserMember,
  };
});

vi.mock("./post.repository.js", async () => {
  const fakes = await import("../../test/fakeStores.js");
  return {
    ensurePostIndexes: () => Promise.resolve(),
    insertPost: fakes.insertFakePost,
    findPostById: fakes.findFakePostById,
    deletePostById: fakes.deleteFakePostById,
    findCirclePostPage: fakes.findFakeCirclePostPage,
  };
});

vi.mock("../../shared/middleware/rateLimit.js", () => {
  const passThrough: RequestHandler = (_req, _res, next) => {
    next();
  };
  return { apiLimiter: passThrough, authLimiter: passThrough };
});

const { app } = await import("../../app.js");

interface PostBody {
  post: PostView;
}

interface PageBody {
  items: PostView[];
  nextCursor: string | null;
}

interface ErrorBody {
  error: { code: string; message: string };
}

const PREMIER_LEAGUE: CircleItem = {
  id: "674000000000000000000001",
  name: "Premier League",
  slug: "premier-league",
  category: "football",
  description: "English top-flight football discussion.",
  memberCount: 1,
  createdAt: new Date().toISOString(),
};

let memberCookie = "";
let outsiderCookie = "";

function cookieFor(userId: string): string {
  return `${SESSION_COOKIE_NAME}=${signSessionToken(userId)}`;
}

function take(text: string): Record<string, unknown> {
  return { circleId: PREMIER_LEAGUE.id, type: "take", text };
}

async function post(body: Record<string, unknown>, cookie = memberCookie) {
  return request(app).post("/api/v1/posts").set("Cookie", cookie).send(body);
}

beforeEach(async () => {
  resetFakeStores();
  seedFakeCircle(PREMIER_LEAGUE);
  const member = await insertUser({
    username: "tunde_fc",
    email: "tunde@example.com",
    displayName: "Tunde",
    passwordHash: "fake-hash",
  });
  const outsider = await insertUser({
    username: "outsider",
    email: "outsider@example.com",
    displayName: "Outsider",
    passwordHash: "fake-hash",
  });
  await insertFakeMembership(member.id, PREMIER_LEAGUE.id);
  memberCookie = cookieFor(member.id);
  outsiderCookie = cookieFor(outsider.id);
});

describe("POST /api/v1/posts", () => {
  it("needs a signed-in user", async () => {
    const response = await request(app).post("/api/v1/posts").send(take("Hi"));
    expect(response.status).toBe(401);
  });

  it("creates a take for a member, with its author and circle", async () => {
    const response = await post(take("  Osimhen should start.  "));
    expect(response.status).toBe(201);
    const body = response.body as PostBody;
    expect(body.post.type).toBe("take");
    expect(body.post.text).toBe("Osimhen should start.");
    expect(body.post.details).toBeNull();
    expect(body.post.author.username).toBe("tunde_fc");
    expect(body.post.circle).toEqual({
      id: PREMIER_LEAGUE.id,
      slug: "premier-league",
      name: "Premier League",
    });
    expect(body.post.isMine).toBe(true);
    expect(body.post.likeCount).toBe(0);
  });

  it("stops someone who hasn't joined the circle", async () => {
    const response = await post(take("Hello"), outsiderCookie);
    expect(response.status).toBe(403);
    expect((response.body as ErrorBody).error.code).toBe("NOT_A_MEMBER");
    expect(fakePostCount()).toBe(0);
  });

  it("says when the circle doesn't exist", async () => {
    const response = await post({
      ...take("Hello"),
      circleId: "674000000000000000000099",
    });
    expect(response.status).toBe(404);
    expect((response.body as ErrorBody).error.code).toBe("CIRCLE_NOT_FOUND");
  });

  it("rejects an empty take", async () => {
    const response = await post(take("   "));
    expect(response.status).toBe(400);
    expect((response.body as ErrorBody).error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects extra fields, like the old voting sides", async () => {
    const response = await post({ ...take("Pick one"), sideA: "Yes" });
    expect(response.status).toBe(400);
  });

  it("creates a match prediction and rejects impossible scores", async () => {
    const good = await post({
      circleId: PREMIER_LEAGUE.id,
      type: "match",
      details: { home: "Arsenal", away: "Chelsea", homeGoals: 2, awayGoals: 2 },
    });
    expect(good.status).toBe(201);
    expect((good.body as PostBody).post.details).toEqual({
      home: "Arsenal",
      away: "Chelsea",
      homeGoals: 2,
      awayGoals: 2,
    });

    const bad = await post({
      circleId: PREMIER_LEAGUE.id,
      type: "match",
      details: {
        home: "Arsenal",
        away: "Chelsea",
        homeGoals: 100,
        awayGoals: 0,
      },
    });
    expect(bad.status).toBe(400);
  });

  it("needs a diary to have a rating or progress, not both", async () => {
    const base = { circleId: PREMIER_LEAGUE.id, type: "diary" };
    const rated = await post({
      ...base,
      details: { title: "Deal Breaker", rating: 4.5 },
    });
    expect(rated.status).toBe(201);
    expect((rated.body as PostBody).post.details).toEqual({
      title: "Deal Breaker",
      creator: "",
      rating: 4.5,
      progress: null,
    });

    const both = await post({
      ...base,
      details: { title: "Deal Breaker", rating: 4, progress: 50 },
    });
    expect(both.status).toBe(400);

    const neither = await post({ ...base, details: { title: "Deal Breaker" } });
    expect(neither.status).toBe(400);

    const quarterStar = await post({
      ...base,
      details: { title: "Deal Breaker", rating: 3.25 },
    });
    expect(quarterStar.status).toBe(400);
  });

  it("starts a live post with its first update", async () => {
    const response = await post({
      circleId: PREMIER_LEAGUE.id,
      type: "live",
      details: {
        score: "MCI 1-1 ARS",
        update: { minute: "52'", text: "Yellow card" },
      },
    });
    expect(response.status).toBe(201);
    expect((response.body as PostBody).post.details).toEqual({
      score: "MCI 1-1 ARS",
      updates: [{ minute: "52'", text: "Yellow card" }],
    });
  });

  it("creates an event and refuses one that already started days ago", async () => {
    const soon = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    const good = await post({
      circleId: PREMIER_LEAGUE.id,
      type: "event",
      details: { title: "Rooftop watch party", startsAt: soon, place: "Yaba" },
    });
    expect(good.status).toBe(201);

    const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const bad = await post({
      circleId: PREMIER_LEAGUE.id,
      type: "event",
      details: { title: "Too late", startsAt: old },
    });
    expect(bad.status).toBe(400);
  });

  it("doesn't take moments until photos arrive", async () => {
    const response = await post({
      circleId: PREMIER_LEAGUE.id,
      type: "moment",
      text: "Kick-off",
    });
    expect(response.status).toBe(400);
  });
});

describe("GET and DELETE /api/v1/posts/:id", () => {
  it("opens a post, for anyone signed in", async () => {
    const created = (await post(take("Open me"))).body as PostBody;
    const response = await request(app)
      .get(`/api/v1/posts/${created.post.id}`)
      .set("Cookie", outsiderCookie);
    expect(response.status).toBe(200);
    const body = response.body as PostBody;
    expect(body.post.text).toBe("Open me");
    expect(body.post.isMine).toBe(false);
  });

  it("says when a post doesn't exist, and rejects a bad link", async () => {
    const missing = await request(app)
      .get("/api/v1/posts/674000000000000000000077")
      .set("Cookie", memberCookie);
    expect(missing.status).toBe(404);
    expect((missing.body as ErrorBody).error.code).toBe("POST_NOT_FOUND");

    const bad = await request(app)
      .get("/api/v1/posts/not-an-id")
      .set("Cookie", memberCookie);
    expect(bad.status).toBe(400);
  });

  it("lets only the author delete", async () => {
    const created = (await post(take("Delete me"))).body as PostBody;
    const path = `/api/v1/posts/${created.post.id}`;

    const other = await request(app).delete(path).set("Cookie", outsiderCookie);
    expect(other.status).toBe(403);
    expect((other.body as ErrorBody).error.code).toBe("NOT_YOUR_POST");

    const mine = await request(app).delete(path).set("Cookie", memberCookie);
    expect(mine.status).toBe(204);

    const gone = await request(app).get(path).set("Cookie", memberCookie);
    expect(gone.status).toBe(404);
  });
});

describe("GET /api/v1/circles/:slug/posts", () => {
  it("lists a circle's posts newest first, a page at a time", async () => {
    await post(take("First"));
    await post(take("Second"));
    await post(take("Third"));

    const first = await request(app)
      .get("/api/v1/circles/premier-league/posts?limit=2")
      .set("Cookie", outsiderCookie);
    expect(first.status).toBe(200);
    const page1 = first.body as PageBody;
    expect(page1.items.map((item) => item.text)).toEqual(["Third", "Second"]);
    expect(page1.nextCursor).not.toBeNull();

    const second = await request(app)
      .get(
        `/api/v1/circles/premier-league/posts?limit=2&cursor=${String(page1.nextCursor)}`,
      )
      .set("Cookie", outsiderCookie);
    const page2 = second.body as PageBody;
    expect(page2.items.map((item) => item.text)).toEqual(["First"]);
    expect(page2.nextCursor).toBeNull();
  });

  it("returns an empty page for a quiet circle", async () => {
    const response = await request(app)
      .get("/api/v1/circles/premier-league/posts")
      .set("Cookie", memberCookie);
    expect(response.status).toBe(200);
    expect(response.body as PageBody).toEqual({ items: [], nextCursor: null });
  });

  it("says when the circle doesn't exist", async () => {
    const response = await request(app)
      .get("/api/v1/circles/no-such-circle/posts")
      .set("Cookie", memberCookie);
    expect(response.status).toBe(404);
  });
});
