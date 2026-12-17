import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { endAnimation, setReducedMotion } from "../test/motion.ts";
import { renderRoute } from "../test/renderRoute.tsx";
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

function signedInWithMotion(): void {
  setReducedMotion(false);
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
    http.get(`${API}/users/johnnymax`, () =>
      HttpResponse.json({ profile: MY_PROFILE }),
    ),
  );
}

async function openList(): Promise<{
  dialog: HTMLElement;
  user: ReturnType<typeof renderRoute>["user"];
}> {
  const { user } = renderRoute("/profile");
  await user.click(await screen.findByRole("button", { name: "Edit profile" }));
  const dialog = await screen.findByRole("dialog", { name: "Edit profile" });
  return { dialog, user };
}

function fieldLayer(): HTMLElement {
  const layer = screen
    .getByRole("textbox", { name: "Name" })
    .closest("div.absolute");
  if (!(layer instanceof HTMLElement)) {
    throw new Error("No field layer found");
  }
  return layer;
}

describe("edit profile slides", () => {
  it("slides up when it opens", async () => {
    signedInWithMotion();
    const { dialog } = await openList();

    expect(dialog.className).toContain("motion-safe:animate-slide-up");
  });

  it("slides down and only closes when the slide ends", async () => {
    signedInWithMotion();
    const { dialog, user } = await openList();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(dialog.className).toContain("motion-safe:animate-slide-down");
    expect(screen.getByRole("dialog", { name: "Edit profile" })).toBe(dialog);

    endAnimation(dialog);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ignores a slide ending inside it", async () => {
    signedInWithMotion();
    const { dialog, user } = await openList();

    await user.click(screen.getByRole("button", { name: "Back" }));
    endAnimation(screen.getByRole("heading", { name: "Edit profile" }));

    expect(screen.getByRole("dialog", { name: "Edit profile" })).toBe(dialog);
  });

  it("still closes if the slide never reports that it ended", async () => {
    signedInWithMotion();
    const { user } = await openList();

    await user.click(screen.getByRole("button", { name: "Back" }));

    await waitFor(
      () => {
        expect(screen.queryByRole("dialog")).toBeNull();
      },
      { timeout: 1500 },
    );
  });

  it("slides a field page down before going back to the list", async () => {
    signedInWithMotion();
    const { user } = await openList();

    await user.click(screen.getByRole("button", { name: /^Name/ }));
    const layer = fieldLayer();
    expect(layer.className).toContain("motion-safe:animate-slide-up");

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(layer.className).toContain("motion-safe:animate-slide-down");

    endAnimation(layer);
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Edit profile" })).toBeTruthy();
  });
});
