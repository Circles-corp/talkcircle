import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Jelly } from "./Jelly.tsx";

function filterIdOf(jelly: HTMLElement): string {
  const filter = jelly.querySelector("filter");
  if (filter === null) {
    throw new Error("Jelly has no filter");
  }
  return filter.id;
}

describe("Jelly loader", () => {
  it("is hidden from screen readers and 24px by default", () => {
    render(<Jelly />);
    const jelly = screen.getByTestId("jelly");
    expect(jelly.getAttribute("aria-hidden")).toBe("true");
    expect(jelly.style.width).toBe("24px");
  });

  it("gives each loader on the screen its own filter", () => {
    render(
      <>
        <Jelly />
        <Jelly />
      </>,
    );
    const [first, second] = screen.getAllByTestId("jelly");
    if (first === undefined || second === undefined) {
      throw new Error("Expected two loaders");
    }
    expect(filterIdOf(first)).not.toBe(filterIdOf(second));
  });

  it("falls back to 24px when the size is not usable", () => {
    render(<Jelly size={-5} />);
    expect(screen.getByTestId("jelly").style.width).toBe("24px");
  });
});
