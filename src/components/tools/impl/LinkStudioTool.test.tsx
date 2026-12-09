import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

  it("shows the detected source while a supported URL is entered", async () => {
    render(<LinkStudioTool />);
    const input = screen.getByRole("textbox", { name: /video link url/i });
    fireEvent.change(input, { target: { value: "https://www.youtube.com/watch?v=test" } });
    expect(screen.getByText("YouTube")).toBeTruthy();
  });
});
