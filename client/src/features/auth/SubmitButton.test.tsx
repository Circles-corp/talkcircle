import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SubmitButton } from "./SubmitButton.tsx";

describe("submit button", () => {
  it("shows the label when not busy", () => {
    render(
      <SubmitButton label="Log in" busyLabel="Logging in…" isBusy={false} />,
    );
    const button = screen.getByRole("button", { name: "Log in" });
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-busy")).toBe("false");
  });

  it("shows the busy label, with no spinner, and switches off while busy", () => {
    render(<SubmitButton label="Log in" busyLabel="Logging in…" isBusy />);
    const button = screen.getByRole("button", { name: "Logging in…" });
    expect(button.hasAttribute("disabled")).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.children).toHaveLength(0);
  });
});
