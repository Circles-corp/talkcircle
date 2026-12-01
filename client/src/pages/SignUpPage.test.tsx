import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, server } from "../test/server.ts";
import { currentPath, renderRoute } from "../test/renderRoute.tsx";

const NEW_USER = {
  id: "user-new",
  username: "ekaette_fc",
  email: "ekaette@example.com",
  displayName: "Ekaette",
  bio: "",
  followerCount: 0,
  followingCount: 0,
  createdAt: "2026-12-01T09:00:00.000Z",
};

describe("sign up", () => {
  it("pre-fills an invite link and sends cleaned-up details", async () => {
    let sentBody: unknown = null;
    server.use(
      http.post(`${API}/auth/register`, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json({ user: NEW_USER }, { status: 201 });
      }),
    );
    const { router, user } = renderRoute("/signup?invite=pinned26");

    const invite = await screen.findByLabelText("Invite code");
    expect(invite).toHaveProperty("value", "PINNED26");

    await user.type(screen.getByLabelText("Your name"), " Ekaette ");
    await user.type(screen.getByLabelText("Username"), "Ekaette_FC");
    await user.type(screen.getByLabelText("Email"), "Ekaette@Example.com");
    await user.type(screen.getByLabelText("Password"), "matchday26");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(currentPath(router)).toBe("/explore");
    });
    expect(sentBody).toEqual({
      inviteCode: "PINNED26",
      username: "ekaette_fc",
      email: "ekaette@example.com",
      password: "matchday26",
      displayName: "Ekaette",
    });
  });

  it("puts an invalid invite error under the invite box", async () => {
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json(
          {
            error: {
              code: "INVALID_INVITE",
              message: "That invite code is not valid",
            },
          },
          { status: 400 },
        ),
      ),
    );
    const { user } = renderRoute("/signup");

    await user.type(await screen.findByLabelText("Invite code"), "WRONG123");
    await user.type(screen.getByLabelText("Your name"), "Ekaette");
    await user.type(screen.getByLabelText("Username"), "ekaette_fc");
    await user.type(screen.getByLabelText("Email"), "ekaette@example.com");
    await user.type(screen.getByLabelText("Password"), "matchday26");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText("That invite code is not valid"),
    ).toBeTruthy();
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByLabelText("Invite code"));
    });
  });

  it("explains a taken username or email from the real server", async () => {
    server.use(
      http.post(`${API}/auth/register`, () =>
        HttpResponse.json(
          {
            error: {
              code: "CONFLICT",
              message: "A record with these details already exists",
            },
          },
          { status: 409 },
        ),
      ),
    );
    const { user } = renderRoute("/signup");

    await user.type(await screen.findByLabelText("Invite code"), "PINNED26");
    await user.type(screen.getByLabelText("Your name"), "Ekaette");
    await user.type(screen.getByLabelText("Username"), "johnnymax");
    await user.type(screen.getByLabelText("Email"), "ekaette@example.com");
    await user.type(screen.getByLabelText("Password"), "matchday26");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("already registered");
  });

  it("hides the invite box when registration is open", async () => {
    server.use(
      http.get(`${API}/auth/registration`, () =>
        HttpResponse.json({ mode: "open" }),
      ),
    );
    renderRoute("/signup");

    expect(await screen.findByText("NEW HERE")).toBeTruthy();
    expect(screen.queryByLabelText("Invite code")).toBeNull();
  });
});
