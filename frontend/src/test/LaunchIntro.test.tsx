import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INTRO_SESSION_KEY, LaunchIntro } from "../components/LaunchIntro";

describe("LaunchIntro", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it("renders once per session, displays logo and tagline, and auto-dismisses", () => {
    render(<LaunchIntro />);

    expect(screen.getByTestId("launch-intro")).toBeInTheDocument();
    expect(screen.getByAltText("CompileBRO")).toHaveAttribute("src", "/gemini-svg.svg");
    expect(screen.getByText(/Your Coding Workspace/i)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1900);
    });

    expect(screen.queryByTestId("launch-intro")).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(INTRO_SESSION_KEY)).toBe("1");

    // Subsequent mount in the same session does not show intro
    cleanup();
    render(<LaunchIntro />);
    expect(screen.queryByTestId("launch-intro")).not.toBeInTheDocument();
  });

  it("can be skipped via button click or Escape key", () => {
    render(<LaunchIntro />);
    fireEvent.click(screen.getByRole("button", { name: /Skip intro/i }));
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.queryByTestId("launch-intro")).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(INTRO_SESSION_KEY)).toBe("1");

    // Test Escape key dismissal
    window.sessionStorage.clear();
    cleanup();
    render(<LaunchIntro />);
    expect(screen.getByTestId("launch-intro")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("launch-intro")).not.toBeInTheDocument();
  });

  it("shortens duration when prefers-reduced-motion is enabled", () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      render(<LaunchIntro />);
      expect(screen.getByTestId("launch-intro")).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(650);
      });
      expect(screen.queryByTestId("launch-intro")).not.toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
