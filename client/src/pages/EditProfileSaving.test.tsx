import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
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

function gate(): { wait: Promise<void>; release: () => void } {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

describe("edit profile saving", () => {
  it("shows the spinner on Done while saving, then goes back", async () => {
    const held = gate();
    server.use(
      http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
      http.get(`${API}/users/johnnymax`, () =>
        HttpResponse.json({ profile: MY_PROFILE }),
      ),
      http.patch(`${API}/users/me`, async () => {
        await held.wait;
        return HttpResponse.json({ user: { ...ME, status: "Match day" } });
      }),
    );
    const { user } = renderRoute("/profile");

    await user.click(
      await screen.findByRole("button", { name: "Edit profile" }),
    );
    await user.click(await screen.findByRole("button", { name: /Status/ }));
    await user.type(
      await screen.findByRole("textbox", { name: "Status" }),
      "Match day",
    );
    expect(screen.queryByTestId("action-spinner")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Done" }));

    const saving = await screen.findByRole("button", { name: "Saving" });
    expect(saving.hasAttribute("disabled")).toBe(true);
    expect(saving.contains(screen.getByTestId("action-spinner"))).toBe(true);

    held.release();

    expect((await screen.findByRole("status")).textContent).toBe("Saved");
    expect(screen.queryByTestId("action-spinner")).toBeNull();
  });
});
