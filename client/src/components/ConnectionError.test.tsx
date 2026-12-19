import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConnectionError } from "./ConnectionError.tsx";

function setOnline(isOnline: boolean): void {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    get: () => isOnline,
  });
}

function goOnline(isOnline: boolean): void {
  setOnline(isOnline);
  act(() => {
    window.dispatchEvent(new Event(isOnline ? "online" : "offline"));
  });
}

afterEach(() => {
  Reflect.deleteProperty(navigator, "onLine");
});

describe("ConnectionError", () => {
  it("says the page couldn't load when the phone is online", () => {
    setOnline(true);
    render(<ConnectionError onRetry={() => undefined} />);

    expect(
      screen.getByRole("heading", { name: "Couldn't load this page" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Check your connection and try again."),
    ).toBeTruthy();
  });

  it("uses the title it is given", () => {
    setOnline(true);
    render(
      <ConnectionError
        title="Couldn't load this circle"
        level={1}
        onRetry={() => undefined}
      />,
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Couldn't load this circle",
      }),
    ).toBeTruthy();
  });

  it("says you're offline when the phone has no connection", () => {
    setOnline(false);
    render(
      <ConnectionError
        title="Couldn't load circles"
        onRetry={() => undefined}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "You're offline" }),
    ).toBeTruthy();
    expect(screen.queryByText("Couldn't load circles")).toBeNull();
  });

  it("changes the heading when the connection comes and goes", () => {
    setOnline(false);
    render(<ConnectionError onRetry={() => undefined} />);

    goOnline(true);
    expect(
      screen.getByRole("heading", { name: "Couldn't load this page" }),
    ).toBeTruthy();

    goOnline(false);
    expect(
      screen.getByRole("heading", { name: "You're offline" }),
    ).toBeTruthy();
  });

  it("calls onRetry when Retry is tapped", async () => {
    setOnline(true);
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(<ConnectionError onRetry={onRetry} />);

    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows the Jelly loader instead of the error while retrying", () => {
    setOnline(true);
    render(<ConnectionError isRetrying onRetry={() => undefined} />);

    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByTestId("jelly")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
  });
});
