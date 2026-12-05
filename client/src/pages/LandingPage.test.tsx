import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, server } from "../test/server.ts";
import { currentPath, renderRoute } from "../test/renderRoute.tsx";

const DEMO_USER = {
  id: "user-demo",
  username: "demo",
  email: "demo@example.com",
  displayName: "Demo Fan",
  bio: "",
  followerCount: 0,
  followingCount: 0,
  createdAt: "2026-11-01T09:00:00.000Z",
};

describe("welcome screen", () => {
  it("invites a signed-out visitor to join or log in", async () => {
    renderRoute("/");

    await screen.findByRole("heading", { name: "Join Tag-in" });
    expect(
      screen
        .getByRole("link", { name: "Join with an invite" })
        .getAttribute("href"),
    ).toBe("/signup");
    expect(
      screen.getByRole("link", { name: "Log in" }).getAttribute("href"),
    ).toBe("/login");
  });

  it("opens sign up from the join button", async () => {
    const { router, user } = renderRoute("/");

    await user.click(
      await screen.findByRole("link", { name: "Join with an invite" }),
    );

    await waitFor(() => {
      expect(currentPath(router)).toBe("/signup");
    });
  });

  it("sends a signed-in user straight to Home", async () => {
    server.use(
      http.get(`${API}/auth/me`, () => HttpResponse.json({ user: DEMO_USER })),
    );
    const { router } = renderRoute("/");

    await waitFor(() => {
      expect(currentPath(router)).toBe("/home");
    });
  });

  it("still shows the welcome screen when the session check fails", async () => {
    server.use(http.get(`${API}/auth/me`, () => HttpResponse.error()));
    renderRoute("/");

    await screen.findByRole("heading", { name: "Join Tag-in" });
  });
});
