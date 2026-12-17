import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { currentPath, renderRoute } from "../test/renderRoute.tsx";
import { API, server } from "../test/server.ts";
import type { PublicUser } from "../types/auth.ts";
import type { ProfileView } from "../types/profile.ts";

const ME: PublicUser = {
  id: "user-me",
  username: "johnnymax",
  email: "johnny@example.com",
  displayName: "Johnnymax",
  bio: "Building Tagin.",
  status: "",
  followerCount: 25,
  followingCount: 10,
  createdAt: "2026-10-01T09:00:00.000Z",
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

const TOBI: ProfileView = {
  id: "user-tobi",
  username: "tobi",
  displayName: "Tobi Ade",
  bio: "Super Eagles every match day.",
  status: "Watching Nigeria vs Ghana",
  followerCount: 3,
  followingCount: 7,
  createdAt: "2026-12-09T12:00:00.000Z",
  isFollowing: false,
};

function signedIn(): void {
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
    http.get(`${API}/users/johnnymax`, () =>
      HttpResponse.json({ profile: MY_PROFILE }),
    ),
    http.get(`${API}/users/tobi`, () => HttpResponse.json({ profile: TOBI })),
  );
}

function gate(): { wait: Promise<void>; release: () => void } {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

describe("profile page", () => {
  it("shows another fan's profile", async () => {
    signedIn();
    renderRoute("/u/tobi");

    expect(
      await screen.findByRole("heading", { name: "Tobi Ade" }),
    ).toBeTruthy();
    expect(screen.getByText("@tobi")).toBeTruthy();
    expect(screen.getByText("Watching Nigeria vs Ghana")).toBeTruthy();
    expect(screen.getByText("Super Eagles every match day.")).toBeTruthy();
    expect(screen.getByText("Dec 9, 2026")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Follow" })).toBeTruthy();
  });

  it("shows Message, More and Share in place but switched off for now", async () => {
    signedIn();
    renderRoute("/u/tobi");

    await screen.findByRole("heading", { name: "Tobi Ade" });

    for (const name of ["Message", "More", "Share"]) {
      expect(
        screen.getByRole("button", { name }).hasAttribute("disabled"),
      ).toBe(true);
    }
    expect(screen.queryByRole("button", { name: "Settings" })).toBeNull();
    expect(screen.getByRole("button", { name: "Back" })).toBeTruthy();
  });

  it("shows your own tabs, with Saved, and Share switched off for now", async () => {
    signedIn();
    const { user } = renderRoute("/profile");

    await screen.findByRole("heading", { name: "Johnnymax" });

    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Main",
      "Posts",
      "Diary",
      "Saved",
    ]);
    expect(
      screen.getByRole("button", { name: "Share" }).hasAttribute("disabled"),
    ).toBe(true);
    for (const name of [
      "Edit profile",
      "What are you watching or reading today?",
    ]) {
      expect(
        screen.getByRole("button", { name }).hasAttribute("disabled"),
      ).toBe(false);
    }
    expect(screen.queryByRole("button", { name: "Saved" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(
      screen.getByRole("link", { name: "Settings" }).getAttribute("href"),
    ).toBe("/settings");

    await user.click(screen.getByRole("tab", { name: "Saved" }));

    expect(screen.getByText("Only you can see what you save.")).toBeTruthy();
  });

  it("hides the Saved tab on someone else's profile", async () => {
    signedIn();
    renderRoute("/u/tobi");

    await screen.findByRole("heading", { name: "Tobi Ade" });

    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Main",
      "Posts",
      "Diary",
    ]);
  });

  it("flips Follow at once and keeps the server's count", async () => {
    signedIn();
    const held = gate();
    server.use(
      http.post(`${API}/users/tobi/follow`, async () => {
        await held.wait;
        return HttpResponse.json({
          profile: { ...TOBI, isFollowing: true, followerCount: 9 },
        });
      }),
    );
    const { user } = renderRoute("/u/tobi");

    await user.click(await screen.findByRole("button", { name: "Follow" }));

    expect(
      await screen.findByRole("button", { name: "Following" }),
    ).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();

    held.release();

    expect(await screen.findByText("9")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Following" })).toBeTruthy();
  });

  it("puts the button back and says so when follow fails", async () => {
    signedIn();
    server.use(
      http.post(`${API}/users/tobi/follow`, () =>
        HttpResponse.json(
          { error: { code: "INTERNAL", message: "Something went wrong" } },
          { status: 500 },
        ),
      ),
    );
    const { user } = renderRoute("/u/tobi");

    await user.click(await screen.findByRole("button", { name: "Follow" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Couldn't follow. Try again.",
    );
    expect(screen.getByRole("button", { name: "Follow" })).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
  });

  it("sends one request at a time and skips a choice that ends where it started", async () => {
    signedIn();
    const held = gate();
    let follows = 0;
    let unfollows = 0;
    server.use(
      http.post(`${API}/users/tobi/follow`, async () => {
        follows += 1;
        await held.wait;
        return HttpResponse.json({
          profile: { ...TOBI, isFollowing: true, followerCount: 4 },
        });
      }),
      http.delete(`${API}/users/tobi/follow`, () => {
        unfollows += 1;
        return HttpResponse.json({ profile: TOBI });
      }),
    );
    const { user } = renderRoute("/u/tobi");

    await user.click(await screen.findByRole("button", { name: "Follow" }));
    await user.click(await screen.findByRole("button", { name: "Following" }));
    await user.click(await screen.findByRole("button", { name: "Follow" }));

    expect(
      await screen.findByRole("button", { name: "Following" }),
    ).toBeTruthy();
    held.release();

    await waitFor(() => {
      expect(follows).toBe(1);
    });
    expect(screen.getByRole("button", { name: "Following" })).toBeTruthy();
    expect(unfollows).toBe(0);
  });

  it("sends the last choice after the first request finishes", async () => {
    signedIn();
    const held = gate();
    let unfollows = 0;
    server.use(
      http.post(`${API}/users/tobi/follow`, async () => {
        await held.wait;
        return HttpResponse.json({
          profile: { ...TOBI, isFollowing: true, followerCount: 4 },
        });
      }),
      http.delete(`${API}/users/tobi/follow`, () => {
        unfollows += 1;
        return HttpResponse.json({ profile: TOBI });
      }),
    );
    const { user } = renderRoute("/u/tobi");

    await user.click(await screen.findByRole("button", { name: "Follow" }));
    await user.click(await screen.findByRole("button", { name: "Following" }));
    held.release();

    await waitFor(() => {
      expect(unfollows).toBe(1);
    });
    expect(await screen.findByRole("button", { name: "Follow" })).toBeTruthy();
  });

  it("says when no one has that username", async () => {
    signedIn();
    server.use(
      http.get(`${API}/users/nobody`, () =>
        HttpResponse.json(
          {
            error: { code: "NOT_FOUND", message: "No one has that username." },
          },
          { status: 404 },
        ),
      ),
    );
    renderRoute("/u/nobody");

    expect(
      await screen.findByRole("heading", { name: "Profile not found" }),
    ).toBeTruthy();
  });

  it("does not ask the server about a username that can't exist", async () => {
    signedIn();
    renderRoute("/u/a!");

    expect(
      await screen.findByRole("heading", { name: "Profile not found" }),
    ).toBeTruthy();
  });

  it("sends your own username to your profile", async () => {
    signedIn();
    const { router } = renderRoute("/u/JohnnyMax");

    expect(
      await screen.findByRole("heading", { name: "Johnnymax" }),
    ).toBeTruthy();
    expect(currentPath(router)).toBe("/profile");
    expect(screen.queryByRole("button", { name: "Follow" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Log out" })).toBeNull();
  });

  it("offers a retry when the profile can't load", async () => {
    signedIn();
    let attempts = 0;
    server.use(
      http.get(`${API}/users/tobi`, () => {
        attempts += 1;
        if (attempts === 1) {
          return HttpResponse.error();
        }
        return HttpResponse.json({ profile: TOBI });
      }),
    );
    const { user } = renderRoute("/u/tobi");

    await user.click(await screen.findByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "Tobi Ade" }),
    ).toBeTruthy();
  });
});
