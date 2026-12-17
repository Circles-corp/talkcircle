import { screen, waitFor, within } from "@testing-library/react";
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

function signedIn(): void {
  server.use(
    http.get(`${API}/auth/me`, () => HttpResponse.json({ user: ME })),
    http.get(`${API}/users/johnnymax`, () =>
      HttpResponse.json({ profile: MY_PROFILE }),
    ),
  );
}

async function openList(): Promise<ReturnType<typeof renderRoute>> {
  const rendered = renderRoute("/profile");
  await rendered.user.click(
    await screen.findByRole("button", { name: "Edit profile" }),
  );
  await screen.findByRole("dialog", { name: "Edit profile" });
  return rendered;
}

function textField(name: string): HTMLInputElement | HTMLTextAreaElement {
  const element = screen.getByRole("textbox", { name });
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement
  ) {
    return element;
  }
  throw new Error(`${name} is not a text field`);
}

function doneButton(): HTMLElement {
  return screen.getByRole("button", { name: "Done" });
}

describe("edit profile", () => {
  it("lists your details, with photo, banner and links switched off for now", async () => {
    signedIn();
    await openList();

    const dialog = screen.getByRole("dialog", { name: "Edit profile" });
    expect(within(dialog).getByRole("button", { name: /Name/ })).toBeTruthy();
    expect(within(dialog).getByText("johnnymax")).toBeTruthy();
    expect(within(dialog).getByText("Building Tagin.")).toBeTruthy();
    expect(
      within(dialog)
        .getByRole("button", { name: "Change your photo" })
        .hasAttribute("disabled"),
    ).toBe(true);
    expect(
      within(dialog)
        .getByRole("button", { name: /Links/ })
        .hasAttribute("disabled"),
    ).toBe(true);
    expect(
      within(dialog)
        .getByRole("button", { name: /Banner/ })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  it("opens a field on its own page and won't finish with an empty name", async () => {
    signedIn();
    const { user } = await openList();

    await user.click(screen.getByRole("button", { name: /Name/ }));

    await screen.findByRole("dialog", { name: "Name" });
    expect(textField("Name").value).toBe("Johnnymax");
    expect(document.activeElement).toBe(textField("Name"));

    await user.clear(textField("Name"));

    expect(screen.getByText("Name can't be empty")).toBeTruthy();
    expect(doneButton().hasAttribute("disabled")).toBe(true);
  });

  it("saves only the field you changed, then goes back and says Saved", async () => {
    signedIn();
    let sent: unknown = null;
    server.use(
      http.patch(`${API}/users/me`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({
          user: { ...ME, status: "Watching the derby" },
        });
      }),
    );
    const { user } = await openList();

    await user.click(screen.getByRole("button", { name: /Status/ }));
    await user.type(textField("Status"), "  Watching the derby  ");
    expect(screen.getByText("22/60")).toBeTruthy();
    await user.click(doneButton());

    expect((await screen.findByRole("status")).textContent).toBe("Saved");
    expect(sent).toEqual({ status: "Watching the derby" });
    const dialog = screen.getByRole("dialog", { name: "Edit profile" });
    expect(within(dialog).getByText("Watching the derby")).toBeTruthy();
  });

  it("goes back without asking the server when nothing changed", async () => {
    signedIn();
    let saves = 0;
    server.use(
      http.patch(`${API}/users/me`, () => {
        saves += 1;
        return HttpResponse.json({ user: ME });
      }),
    );
    const { user } = await openList();

    await user.click(screen.getByRole("button", { name: /Bio/ }));
    await user.click(doneButton());

    await screen.findByRole("dialog", { name: "Edit profile" });
    expect(saves).toBe(0);
  });

  it("finishes with Enter in a one-line field", async () => {
    signedIn();
    let sent: unknown = null;
    server.use(
      http.patch(`${API}/users/me`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ user: { ...ME, displayName: "Johnny" } });
      }),
    );
    const { user } = await openList();

    await user.click(screen.getByRole("button", { name: /Name/ }));
    await user.clear(textField("Name"));
    await user.type(textField("Name"), "Johnny{Enter}");

    await screen.findByRole("dialog", { name: "Edit profile" });
    expect(sent).toEqual({ displayName: "Johnny" });
  });

  it("opens straight on Status from the bubble, and Cancel returns to the profile", async () => {
    signedIn();
    const { user } = renderRoute("/profile");

    await user.click(
      await screen.findByRole("button", {
        name: "What are you watching or reading today?",
      }),
    );

    await screen.findByRole("dialog", { name: "Status" });
    expect(document.activeElement).toBe(textField("Status"));

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("heading", { name: "Johnnymax" })).toBeTruthy();
  });

  it("keeps your text and shows the problem when saving fails", async () => {
    signedIn();
    server.use(
      http.patch(`${API}/users/me`, () =>
        HttpResponse.json(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Bio must be 160 characters or fewer",
            },
          },
          { status: 400 },
        ),
      ),
    );
    const { user } = await openList();

    await user.click(screen.getByRole("button", { name: /Bio/ }));
    await user.type(textField("Bio"), " More.");
    await user.click(doneButton());

    const dialog = screen.getByRole("dialog", { name: "Bio" });
    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "Bio must be 160 characters or fewer",
    );
    expect(textField("Bio").value).toBe("Building Tagin. More.");
  });

  it("steps back with Escape: field to list, list to profile", async () => {
    signedIn();
    const { user } = await openList();

    await user.click(screen.getByRole("button", { name: /Bio/ }));
    await screen.findByRole("dialog", { name: "Bio" });

    await user.keyboard("{Escape}");
    await screen.findByRole("dialog", { name: "Edit profile" });

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });
});
