import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, server } from "../test/server.ts";
import type { PublicUser } from "../types/auth.ts";
import type { FollowListArgs, ProfileView } from "../types/profile.ts";
import { api } from "./api.ts";
import { makeStore } from "./store.ts";

const ME: PublicUser = {
  id: "user-me",
  username: "johnnymax",
  email: "johnny@example.com",
  displayName: "Johnnymax",
  bio: "",
  status: "",
  followerCount: 25,
  followingCount: 5,
  createdAt: "2026-10-01T09:00:00.000Z",
};

const DEMO: ProfileView = {
  id: "user-demo",
  username: "demo",
  displayName: "Demo Fan",
  bio: "Here for the films.",
  status: "Rewatching Heat",
  followerCount: 3,
  followingCount: 7,
  createdAt: "2026-11-01T09:00:00.000Z",
  isFollowing: false,
};

const MY_PROFILE: ProfileView = {
  id: ME.id,
  username: ME.username,
  displayName: ME.displayName,
  bio: ME.bio,
  status: ME.status,
  followerCount: ME.followerCount,
  followingCount: ME.followingCount,
  createdAt: ME.createdAt,
  isFollowing: false,
};

function signedIn(): void {
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
    http.get(`${API}/users/demo`, () => HttpResponse.json({ profile: DEMO })),
    http.get(`${API}/users/johnnymax`, () =>
      HttpResponse.json({ profile: MY_PROFILE }),
    ),
  );
}

async function loadSessionAndProfiles(store: ReturnType<typeof makeStore>) {
  await store.dispatch(api.endpoints.getSession.initiate());
  await store.dispatch(api.endpoints.getProfile.initiate("demo"));
  await store.dispatch(api.endpoints.getProfile.initiate("johnnymax"));
}

function readProfile(
  store: ReturnType<typeof makeStore>,
  username: string,
): ProfileView | undefined {
  return api.endpoints.getProfile.select(username)(store.getState()).data
    ?.profile;
}

function readSessionUser(
  store: ReturnType<typeof makeStore>,
): PublicUser | null | undefined {
  return api.endpoints.getSession.select()(store.getState()).data?.user;
}

describe("profile api", () => {
  it("loads a profile by username", async () => {
    signedIn();
    const store = makeStore();
    const result = await store.dispatch(
      api.endpoints.getProfile.initiate("demo"),
    );
    expect(result.data?.profile).toEqual(DEMO);
  });

  it("flips follow at once, then keeps the server's answer", async () => {
    signedIn();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(`${API}/users/demo/follow`, async () => {
        await gate;
        return HttpResponse.json({
          profile: { ...DEMO, isFollowing: true, followerCount: 10 },
        });
      }),
    );
    const store = makeStore();
    await loadSessionAndProfiles(store);

    const pending = store.dispatch(
      api.endpoints.setFollow.initiate({ username: "demo", follow: true }),
    );

    expect(readProfile(store, "demo")?.isFollowing).toBe(true);
    expect(readProfile(store, "demo")?.followerCount).toBe(4);
    expect(readSessionUser(store)?.followingCount).toBe(6);
    expect(readProfile(store, "johnnymax")?.followingCount).toBe(6);

    release();
    await pending.unwrap();

    expect(readProfile(store, "demo")?.followerCount).toBe(10);
    expect(readProfile(store, "demo")?.isFollowing).toBe(true);
  });

  it("puts everything back when follow fails", async () => {
    signedIn();
    server.use(
      http.post(`${API}/users/demo/follow`, () =>
        HttpResponse.json(
          { error: { code: "INTERNAL", message: "Something went wrong" } },
          { status: 500 },
        ),
      ),
    );
    const store = makeStore();
    await loadSessionAndProfiles(store);

    await expect(
      store
        .dispatch(
          api.endpoints.setFollow.initiate({ username: "demo", follow: true }),
        )
        .unwrap(),
    ).rejects.toBeDefined();

    expect(readProfile(store, "demo")?.isFollowing).toBe(false);
    expect(readProfile(store, "demo")?.followerCount).toBe(3);
    expect(readSessionUser(store)?.followingCount).toBe(5);
    expect(readProfile(store, "johnnymax")?.followingCount).toBe(5);
  });

  it("does not change counts when the choice is already in place", async () => {
    signedIn();
    server.use(
      http.delete(`${API}/users/demo/follow`, () =>
        HttpResponse.json({ profile: DEMO }),
      ),
    );
    const store = makeStore();
    await loadSessionAndProfiles(store);

    await store
      .dispatch(
        api.endpoints.setFollow.initiate({ username: "demo", follow: false }),
      )
      .unwrap();

    expect(readProfile(store, "demo")?.followerCount).toBe(3);
    expect(readSessionUser(store)?.followingCount).toBe(5);
  });

  it("saves profile edits into the session and the cached profile", async () => {
    signedIn();
    let sentBody: unknown = null;
    server.use(
      http.patch(`${API}/users/me`, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json({
          user: { ...ME, status: "Matchday", bio: "Football first." },
        });
      }),
    );
    const store = makeStore();
    await loadSessionAndProfiles(store);

    await store
      .dispatch(
        api.endpoints.updateMyProfile.initiate({
          status: "Matchday",
          bio: "Football first.",
        }),
      )
      .unwrap();

    expect(sentBody).toEqual({ status: "Matchday", bio: "Football first." });
    expect(readSessionUser(store)?.status).toBe("Matchday");
    expect(readProfile(store, "johnnymax")?.status).toBe("Matchday");
    expect(readProfile(store, "johnnymax")?.bio).toBe("Football first.");
  });

  it("pages through a follow list with the cursor", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${API}/users/demo/followers`, ({ request }) => {
        const url = new URL(request.url);
        seen.push(url.search);
        if (url.searchParams.get("cursor") === null) {
          return HttpResponse.json({
            items: [
              { id: "u1", username: "fan_01", displayName: "Fan 01" },
              { id: "u2", username: "fan_02", displayName: "Fan 02" },
            ],
            nextCursor: "abc",
          });
        }
        return HttpResponse.json({
          items: [{ id: "u3", username: "fan_03", displayName: "Fan 03" }],
          nextCursor: null,
        });
      }),
    );
    const store = makeStore();
    const args: FollowListArgs = { username: "demo", side: "followers" };

    await store.dispatch(api.endpoints.getFollowList.initiate(args));
    const first = api.endpoints.getFollowList.select(args)(store.getState());
    expect(first.data?.pages).toHaveLength(1);
    expect(first.hasNextPage).toBe(true);

    await store.dispatch(
      api.endpoints.getFollowList.initiate(args, { direction: "forward" }),
    );
    const second = api.endpoints.getFollowList.select(args)(store.getState());
    const names = second.data?.pages.flatMap((page) =>
      page.items.map((item) => item.username),
    );
    expect(names).toEqual(["fan_01", "fan_02", "fan_03"]);
    expect(second.hasNextPage).toBe(false);
    expect(seen).toEqual(["?limit=20", "?limit=20&cursor=abc"]);
  });
});
