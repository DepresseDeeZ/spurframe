import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LinkStudioTool } from "./LinkStudioTool";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("LinkStudioTool", () => {
  it("renders the serverless detect interface", () => {
    render(<LinkStudioTool />);
    expect(screen.getByRole("textbox", { name: /video link url/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /detect link/i })).toBeTruthy();
  });
});
