import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SubmitButton } from "./SubmitButton.tsx";

describe("submit button", () => {
  it("shows the label, with no spinner, when not busy", () => {
    render(
      <SubmitButton label="Log in" busyLabel="Logging in…" isBusy={false} />,
    );
    const button = screen.getByRole("button", { name: "Log in" });
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-busy")).toBe("false");
    expect(screen.queryByTestId("action-spinner")).toBeNull();
  });

  it("shows the spinner and busy label, and switches off while busy", () => {
    render(<SubmitButton label="Log in" busyLabel="Logging in…" isBusy />);
    const button = screen.getByRole("button", { name: "Logging in…" });
    expect(button.hasAttribute("disabled")).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    const spinner = screen.getByTestId("action-spinner");
    expect(button.contains(spinner)).toBe(true);
    expect(spinner.getAttribute("aria-hidden")).toBe("true");
  });
});
