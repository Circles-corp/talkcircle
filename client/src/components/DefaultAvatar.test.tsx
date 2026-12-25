import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DefaultAvatar } from "./DefaultAvatar.tsx";
import { avatarLookFor } from "../lib/avatarLook.ts";

describe("DefaultAvatar", () => {
  it("is hidden from screen readers and 32px by default", () => {
    render(<DefaultAvatar seed="ada" />);
    const avatar = screen.getByTestId("default-avatar");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.className).toContain("size-8");
  });

  it("uses the colour and direction picked for the seed", () => {
    const look = avatarLookFor("tunde");
    render(<DefaultAvatar seed="tunde" />);
    const avatar = screen.getByTestId("default-avatar");
    expect(avatar.className).toContain(look.backgroundClass);
    expect(avatar.getAttribute("data-mirrored")).toBe(String(look.mirrored));
  });

  it("takes the size from the class it is given", () => {
    render(<DefaultAvatar seed="chioma" className="size-20" />);
    const avatar = screen.getByTestId("default-avatar");
    expect(avatar.className).toContain("size-20");
    expect(avatar.className).not.toContain("size-8");
  });
});
