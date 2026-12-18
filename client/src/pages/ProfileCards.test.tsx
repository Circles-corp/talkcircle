import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { renderRoute } from "../test/renderRoute.tsx";
import { API, server } from "../test/server.ts";
import type { PublicUser } from "../types/auth.ts";
import type { PublicCircle } from "../types/circle.ts";
import type { ProfileView } from "../types/profile.ts";

const ME: PublicUser = {
  id: "user-me",
  username: "johnnymax",
  email: "johnny@example.com",
  displayName: "Johnnymax",
  bio: "",
  status: "",
  followerCount: 25,
  followingCount: 10,
  createdAt: "2026-10-01T09:00:00.000Z",
};

function profileOf(user: PublicUser): ProfileView {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    status: user.status,
    followerCount: user.followerCount,
    followingCount: user.followingCount,
    createdAt: user.createdAt,
    isFollowing: false,
  };
}

function circle(slug: string, name: string, isMember: boolean): PublicCircle {
  return {
    id: `circle-${slug}`,
    name,
    slug,
    category: "football",
    description: "",
    memberCount: 10,
    isMember,
  };
}

function signedIn(circles: PublicCircle[]): void {
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
    http.get(`${API}/users/johnnymax`, () =>
      HttpResponse.json({ profile: profileOf(ME) }),
    ),
    http.get(`${API}/circles`, () => HttpResponse.json({ items: circles })),
  );
}

describe("profile cards", () => {
  it("shows Post to… on your profile with every button switched off", async () => {
    signedIn([]);
    renderRoute("/profile");

    const postTo = await screen.findByRole("region", { name: "Post to…" });
    for (const name of ["Pin to Circles", "Post to Feed", "Add to Story"]) {
      const button = within(postTo).getByRole("button", { name });
      expect(button.hasAttribute("disabled")).toBe(true);
    }
  });

  it("lists only the circles you joined, links them, and shows the first beside your username", async () => {
    signedIn([
      circle("super-eagles", "Super Eagles Watch", true),
      circle("premier-league", "Premier League", false),
      circle("afcon", "AFCON", true),
    ]);
    renderRoute("/profile");

    const card = await screen.findByRole("region", { name: "Circles" });
    const links = within(card).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Super Eagles Watch",
      "AFCON",
    ]);
    expect(links[0]?.getAttribute("href")).toBe("/c/super-eagles");
    expect(screen.getAllByText("Super Eagles Watch")).toHaveLength(2);
    expect(screen.queryByText("Premier League")).toBeNull();
  });

  it("says so when you haven't joined any circles, with no chip", async () => {
    signedIn([circle("premier-league", "Premier League", false)]);
    renderRoute("/profile");

    const card = await screen.findByRole("region", { name: "Circles" });
    expect(within(card).getByText("No circles yet")).toBeTruthy();
    expect(screen.queryByText("Premier League")).toBeNull();
  });

  it("leaves the Circles card out when your circles can't load", async () => {
    signedIn([]);
    let answered = false;
    server.use(
      http.get(`${API}/circles`, () => {
        answered = true;
        return HttpResponse.json(
          { error: { code: "INTERNAL", message: "Something went wrong" } },
          { status: 500 },
        );
      }),
    );
    renderRoute("/profile");

    await screen.findByRole("region", { name: "Friends" });
    await waitFor(() => {
      expect(answered).toBe(true);
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(screen.queryByRole("region", { name: "Circles" })).toBeNull();
    expect(screen.queryByText("No circles yet")).toBeNull();
  });

  it("shows Friends on your profile", async () => {
    signedIn([]);
    renderRoute("/profile");

    const card = await screen.findByRole("region", { name: "Friends" });
    expect(within(card).getByText("No friends yet")).toBeTruthy();
  });

  it("shows Mutual friends, and no Post to… or Circles, on someone else's profile", async () => {
    const amaka: PublicUser = {
      ...ME,
      id: "user-amaka",
      username: "amaka",
      displayName: "Amaka",
    };
    signedIn([circle("super-eagles", "Super Eagles Watch", true)]);
    server.use(
      http.get(`${API}/users/amaka`, () =>
        HttpResponse.json({ profile: profileOf(amaka) }),
      ),
    );
    renderRoute("/u/amaka");

    const card = await screen.findByRole("region", {
      name: "Mutual friends",
    });
    expect(within(card).getByText("No mutual friends yet")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Post to…" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Circles" })).toBeNull();
    expect(screen.queryByText("Super Eagles Watch")).toBeNull();
  });
});
