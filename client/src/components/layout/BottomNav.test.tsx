import { RiBroadcastFill, RiHome5Line } from "@remixicon/react";
import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { JSX } from "react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "../../test/renderRoute.tsx";
import { API, server } from "../../test/server.ts";

const ME = {
  id: "user-me",
  username: "johnnymax",
  email: "johnnymax@example.com",
  displayName: "Johnnymax",
  bio: "",
  status: "",
  followerCount: 0,
  followingCount: 0,
  createdAt: "2026-10-01T09:00:00.000Z",
};

function iconMarkup(icon: JSX.Element): string {
  const { container } = render(icon);
  const markup = container.querySelector("svg")?.innerHTML ?? "";
  container.remove();
  return markup;
}

async function bottomNav(): Promise<HTMLElement> {
  const navs = await screen.findAllByRole("navigation", { name: "Main" });
  const last = navs.at(-1);
  if (last === undefined) {
    throw new Error("No main navigation found");
  }
  return last;
}

describe("bottom bar", () => {
  it("lists the six tabs in order", async () => {
    server.use(
      http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
    );
    renderRoute("/live");

    const links = within(await bottomNav()).getAllByRole("link");

    expect(links.map((link) => link.getAttribute("aria-label"))).toEqual([
      "Home",
      "Explore",
      "Create",
      "Live",
      "Chats",
      "Profile",
    ]);
  });

  it("marks the open tab and draws its filled icon", async () => {
    server.use(
      http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
    );
    renderRoute("/live");

    const nav = await bottomNav();
    const live = within(nav).getByRole("link", { name: "Live" });
    const home = within(nav).getByRole("link", { name: "Home" });

    expect(live.getAttribute("aria-current")).toBe("page");
    expect(home.getAttribute("aria-current")).toBeNull();
    expect(live.querySelector("svg")?.innerHTML).toBe(
      iconMarkup(<RiBroadcastFill />),
    );
    expect(home.querySelector("svg")?.innerHTML).toBe(
      iconMarkup(<RiHome5Line />),
    );
  });

  it("opens the Live page", async () => {
    server.use(
      http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
    );
    renderRoute("/live");

    expect(await screen.findByRole("heading", { name: "Live" })).toBeTruthy();
  });
});
