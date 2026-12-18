import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageLoading } from "./layout/PageLoading";

describe("page loading", () => {
  it("shows the jelly loader and tells screen readers it is loading", () => {
    render(<PageLoading />);
    expect(screen.getByRole("status").textContent).toBe("Loading");
    expect(screen.getByTestId("jelly")).toBeDefined();
  });
});
