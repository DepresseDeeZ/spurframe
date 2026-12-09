import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LinkStudioTool } from "./LinkStudioTool";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("LinkStudioTool", () => {
  it("offers the same-origin local UI when the desktop engine is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    render(<LinkStudioTool />);

    await screen.findByText(/Engine offline at http:\/\/127\.0\.0\.1:4820/i);
    const localLink = screen.getByRole("link", { name: /open local link studio directly/i });
    const downloadLink = screen.getByRole("link", { name: /download windows local engine/i });

    expect(localLink.getAttribute("href")).toBe("http://127.0.0.1:4820/");
    expect(downloadLink.getAttribute("href")).toBe(
      "https://depressedeez.github.io/spurframe/downloads/link-studio-engine.zip",
    );
  });
});
