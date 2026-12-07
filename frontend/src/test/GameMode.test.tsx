import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { CHALLENGES } from "../game/challenges";
import { GAME_STORAGE_KEY } from "../game/storage";

vi.mock("@monaco-editor/react", () => ({
  default: ({
    value,
    onChange,
  }: {
    value?: string;
    onChange?: (val: string) => void;
  }) => (
    <textarea
      aria-label="Code Editor"
      value={value ?? ""}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
}));

describe("Game Mode UI & Navigation", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("navigates to Game Mode via #game tab and preserves Compiler Studio", () => {
    render(<App />);

    const gameTab = screen.getByRole("tab", { name: /Game Mode/i });
    fireEvent.click(gameTab);

    expect(window.location.hash).toBe("#game");
    expect(screen.getByTestId("game-level")).toHaveTextContent("Level 1");
    expect(screen.getByTestId("game-xp")).toHaveTextContent("0 XP");
    expect(screen.getByTestId("game-gems")).toHaveTextContent("0");
  });

  it("toggles between dark and light mode and persists preference", () => {
    render(<App />);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    const lightBtn = screen.getByRole("button", { name: /Switch to light mode/i });
    fireEvent.click(lightBtn);

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(window.localStorage.getItem("compilebro_theme_v1")).toBe("light");

    const darkBtn = screen.getByRole("button", { name: /Switch to dark mode/i });
    fireEvent.click(darkBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("compilebro_theme_v1")).toBe("dark");
  });

  it("filters challenges by difficulty, reveals hints, and awards XP/Gems/Badges on solve", () => {
    window.location.hash = "#game";
    render(<App />);

    // Filter to Beginner
    fireEvent.click(screen.getByRole("button", { name: "beginner" }));
    const firstBeginner = CHALLENGES.find((c) => c.difficulty === "beginner")!;
    fireEvent.click(screen.getByText(firstBeginner.title));

    // Reveal a hint
    fireEvent.click(screen.getByRole("button", { name: /Use Hint/i }));
    expect(screen.getByText(/Contextual Tips/i)).toBeInTheDocument();

    // Select correct answer and submit
    fireEvent.click(screen.getByRole("radio", { name: firstBeginner.correctAnswer }));
    fireEvent.click(screen.getByRole("button", { name: "Submit Answer" }));

    expect(screen.getByRole("status")).toHaveTextContent("Correct!");
    expect(screen.getByText(/Badge Unlocked: First Blood/i)).toBeInTheDocument();

    // Verify localStorage persisted
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.completedChallengeIds).toContain(firstBeginner.id);
    expect(parsed.xp).toBeGreaterThan(0);

    // Remount (simulate page reload) and verify progress & duplicate-reward prevention
    cleanup();
    render(<App />);
    expect(screen.getByTestId("game-xp")).not.toHaveTextContent("0 XP");

    fireEvent.click(screen.getByText(firstBeginner.title));
    expect(screen.getByText(/Already Completed/i)).toBeInTheDocument();
  });

  it("handles incorrect answers with 0 XP/Gems and supports Daily Challenge play", () => {
    window.location.hash = "#game";
    render(<App />);

    // Open Daily Challenge
    fireEvent.click(screen.getByRole("button", { name: /Play Daily/i }));
    const wrongRadio = screen.getAllByRole("radio")[0];
    const correctBanner = screen.queryByText(/Daily Bonus/i);
    expect(correctBanner).toBeInTheDocument();

    // Test incorrect answer on a known beginner challenge
    fireEvent.click(screen.getByRole("button", { name: /Back to Challenges/i }));
    const firstBeginner = CHALLENGES.find((c) => c.difficulty === "beginner")!;
    fireEvent.click(screen.getByText(firstBeginner.title));

    const wrongOption = firstBeginner.options.find((o) => o !== firstBeginner.correctAnswer)!;
    fireEvent.click(screen.getByRole("radio", { name: wrongOption }));
    fireEvent.click(screen.getByRole("button", { name: "Submit Answer" }));

    expect(screen.getByRole("status")).toHaveTextContent("Incorrect Answer");
    expect(screen.getByTestId("game-xp")).toHaveTextContent("0 XP");
    expect(screen.getByTestId("game-gems")).toHaveTextContent("0");

    // Selecting another option clears stale incorrect feedback
    fireEvent.click(screen.getByRole("radio", { name: firstBeginner.correctAnswer }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    // Switching challenges resets selected option
    fireEvent.click(screen.getByRole("button", { name: /Back to Challenges/i }));
    const secondBeginner = CHALLENGES.filter((c) => c.difficulty === "beginner")[1];
    fireEvent.click(screen.getByText(secondBeginner.title));
    const radios = screen.getAllByRole("radio");
    expect(radios.every((r) => r.getAttribute("aria-checked") === "false")).toBe(true);
    void wrongRadio;
  });
});
