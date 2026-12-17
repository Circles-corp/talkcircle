import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { endAnimation, setReducedMotion } from "../test/motion.ts";
import { currentPath, renderRoute } from "../test/renderRoute.tsx";
import { API, server } from "../test/server.ts";
import type { PublicUser } from "../types/auth.ts";

const ME: PublicUser = {
  id: "user-me",
  username: "johnnymax",
  email: "johnny@example.com",
  displayName: "Johnnymax",
  bio: "",
  status: "",
  followerCount: 0,
  followingCount: 0,
  createdAt: "2026-10-01T09:00:00.000Z",
};

function signedIn(): void {
  server.use(http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })));
}

async function settingsPage(): Promise<HTMLElement> {
  const heading = await screen.findByRole("heading", { name: "Settings" });
  const page = heading.closest("header")?.parentElement;
  if (!(page instanceof HTMLElement)) {
    throw new Error("No settings page found");
  }
  return page;
}

describe("settings page", () => {
  it("keeps Log out at the bottom of Settings", async () => {
    signedIn();
    renderRoute("/settings");

    expect(
      await screen.findByRole("heading", { name: "Settings" }),
    ).toBeTruthy();
    const buttons = screen.getAllByRole("button");
    expect(buttons.at(-1)?.textContent).toBe("Log out");
  });

  it("logs you out and sends you to log in", async () => {
    signedIn();
    server.use(
      http.post(
        `${API}/auth/logout`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    const { router, user } = renderRoute("/settings");

    await user.click(await screen.findByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("button", { name: "Log in" })).toBeTruthy();
    expect(currentPath(router)).toBe("/login");
  });

  it("says so when logging out fails", async () => {
    signedIn();
    server.use(
      http.post(`${API}/auth/logout`, () =>
        HttpResponse.json(
          { error: { code: "INTERNAL", message: "Something went wrong" } },
          { status: 500 },
        ),
      ),
    );
    const { router, user } = renderRoute("/settings");

    await user.click(await screen.findByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(currentPath(router)).toBe("/settings");
  });

  it("goes back to your profile when there is nowhere to go back to", async () => {
    signedIn();
    server.use(
      http.get(`${API}/users/johnnymax`, () =>
        HttpResponse.json({ profile: { ...ME, isFollowing: false } }),
      ),
    );
    const { router, user } = renderRoute("/settings");

    await user.click(await screen.findByRole("button", { name: "Back" }));

    expect(
      await screen.findByRole("heading", { name: "Johnnymax" }),
    ).toBeTruthy();
    expect(currentPath(router)).toBe("/profile");
  });

  it("slides up when it opens", async () => {
    setReducedMotion(false);
    signedIn();
    renderRoute("/settings");

    expect((await settingsPage()).className).toContain(
      "motion-safe:animate-page-up",
    );
  });

  it("slides down on Back and only then goes back", async () => {
    setReducedMotion(false);
    signedIn();
    server.use(
      http.get(`${API}/users/johnnymax`, () =>
        HttpResponse.json({ profile: { ...ME, isFollowing: false } }),
      ),
    );
    const { router, user } = renderRoute("/settings");
    const page = await settingsPage();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(page.className).toContain("motion-safe:animate-page-down");
    expect(currentPath(router)).toBe("/settings");

    endAnimation(page);
    expect(
      await screen.findByRole("heading", { name: "Johnnymax" }),
    ).toBeTruthy();
    expect(currentPath(router)).toBe("/profile");
  });
});
