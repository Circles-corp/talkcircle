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

describe("log in", () => {
  it("sends a signed-out visitor to log in, then back where they were going", async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ user: DEMO_USER }),
      ),
    );
    const { router, user } = renderRoute("/explore?tab=books");

    await screen.findByRole("heading", { name: "Welcome back" });
    expect(currentPath(router)).toBe("/login");

    await user.type(screen.getByLabelText("Email"), "Demo@Example.com ");
    await user.type(screen.getByLabelText("Password"), "matchday26");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => {
      expect(currentPath(router)).toBe("/explore?tab=books");
    });
  });

  it("shows each field's problem before sending anything", async () => {
    let requests = 0;
    server.use(
      http.post(`${API}/auth/login`, () => {
        requests += 1;
        return HttpResponse.json({ user: DEMO_USER });
      }),
    );
    const { user } = renderRoute("/login");

    await user.click(await screen.findByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Enter your email")).toBeTruthy();
    expect(screen.getByText("Enter your password")).toBeTruthy();
    expect(requests).toBe(0);
  });

  it("shows the server's message when the password is wrong", async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json(
          {
            error: {
              code: "INVALID_CREDENTIALS",
              message: "Email or password is incorrect",
            },
          },
          { status: 401 },
        ),
      ),
    );
    const { router, user } = renderRoute("/login");

    await user.type(await screen.findByLabelText("Email"), "demo@example.com");
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Email or password is incorrect");
    expect(currentPath(router)).toBe("/login");
  });

  it("explains a network failure instead of crashing", async () => {
    server.use(http.post(`${API}/auth/login`, () => HttpResponse.error()));
    const { user } = renderRoute("/login");

    await user.type(await screen.findByLabelText("Email"), "demo@example.com");
    await user.type(screen.getByLabelText("Password"), "matchday26");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Check your connection");
  });
});
