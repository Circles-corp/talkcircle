import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, server } from "../test/server.ts";
import type { PostView } from "../types/post.ts";
import { api } from "./api.ts";
import { makeStore } from "./store.ts";

function take(id: string): PostView {
  return {
    id,
    type: "take",
    details: null,
    text: `Take ${id}`,
    author: { id: "user-ifeoma", username: "ifeoma", displayName: "Ifeoma" },
    circle: { id: "circle-pl", slug: "premier-league", name: "Premier League" },
    likeCount: 0,
    commentCount: 0,
    createdAt: "2026-12-23T10:00:00.000Z",
    isMine: false,
  };
}

describe("circle posts api", () => {
  it("pages through a circle's posts with the cursor", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${API}/circles/premier-league/posts`, ({ request }) => {
        const url = new URL(request.url);
        seen.push(url.search);
        if (url.searchParams.get("cursor") === null) {
          return HttpResponse.json({
            items: [take("p1"), take("p2")],
            nextCursor: "p2",
          });
        }
        return HttpResponse.json({ items: [take("p3")], nextCursor: null });
      }),
    );
    const store = makeStore();

    await store.dispatch(
      api.endpoints.getCirclePosts.initiate("premier-league"),
    );
    const first = api.endpoints.getCirclePosts.select("premier-league")(
      store.getState(),
    );
    expect(first.hasNextPage).toBe(true);

    await store.dispatch(
      api.endpoints.getCirclePosts.initiate("premier-league", {
        direction: "forward",
      }),
    );
    const second = api.endpoints.getCirclePosts.select("premier-league")(
      store.getState(),
    );
    const ids = second.data?.pages.flatMap((page) =>
      page.items.map((post) => post.id),
    );
    expect(ids).toEqual(["p1", "p2", "p3"]);
    expect(second.hasNextPage).toBe(false);
    expect(seen).toEqual(["?limit=20", "?limit=20&cursor=p2"]);
  });

  it("reports a missing circle as an error", async () => {
    server.use(
      http.get(`${API}/circles/gone/posts`, () =>
        HttpResponse.json(
          { error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." } },
          { status: 404 },
        ),
      ),
    );
    const store = makeStore();

    await store.dispatch(api.endpoints.getCirclePosts.initiate("gone"));
    const result = api.endpoints.getCirclePosts.select("gone")(
      store.getState(),
    );
    expect(result.isError).toBe(true);
    expect(result.error).toMatchObject({ status: 404 });
  });
});
