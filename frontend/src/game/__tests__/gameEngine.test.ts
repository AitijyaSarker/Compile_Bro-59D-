import { describe, expect, it } from "vitest";
import { BADGES } from "../badges";
import { CHALLENGES } from "../challenges";
import {
  calculateLevel,
  DAILY_BONUS_GEMS,
  getDailyChallenge,
  HINT_GEM_COST,
  revealChallengeHint,
  submitChallengeAnswer,
} from "../engine";
import {
  createDefaultProgress,
  GAME_STORAGE_KEY,
  GAME_STORAGE_VERSION,
  loadGameProgress,
  saveGameProgress,
} from "../storage";

describe("Game Engine", () => {
  it("awards XP and Gems per difficulty and prevents duplicate rewards", () => {
    let progress = createDefaultProgress();
    const beg = CHALLENGES.find((c) => c.difficulty === "beginner")!;
    const inter = CHALLENGES.find((c) => c.difficulty === "intermediate")!;
    const adv = CHALLENGES.find((c) => c.difficulty === "advanced")!;

    // Pick a dateKey that does not match any of these three if possible, or just check >= base
    const dateKey = "2026-01-01";
    const dailyId = getDailyChallenge(dateKey).id;

    const r1 = submitChallengeAnswer(progress, beg.id, beg.correctAnswer, dateKey);
    expect(r1.correct).toBe(true);
    expect(r1.alreadyCompleted).toBe(false);
    expect(r1.xpEarned).toBe(beg.id === dailyId ? Math.round(50 * 1.5) : 50);
    expect(r1.gemsEarned).toBe(beg.id === dailyId ? 10 + DAILY_BONUS_GEMS : 10);
    progress = r1.progress;

    // Duplicate submission yields 0 XP/Gems
    const dup = submitChallengeAnswer(progress, beg.id, beg.correctAnswer, dateKey);
    expect(dup.correct).toBe(true);
    expect(dup.alreadyCompleted).toBe(true);
    expect(dup.xpEarned).toBe(0);
    expect(dup.gemsEarned).toBe(0);

    const r2 = submitChallengeAnswer(progress, inter.id, inter.correctAnswer, dateKey);
    expect(r2.xpEarned).toBe(inter.id === dailyId ? Math.round(100 * 1.5) : 100);
    progress = r2.progress;

    const r3 = submitChallengeAnswer(progress, adv.id, adv.correctAnswer, dateKey);
    expect(r3.xpEarned).toBe(adv.id === dailyId ? Math.round(175 * 1.5) : 175);
  });

  it("awards 0 XP and 0 Gems on incorrect answers", () => {
    const progress = createDefaultProgress();
    const challenge = CHALLENGES[0];
    const wrongOption = challenge.options.find((o) => o !== challenge.correctAnswer)!;

    const result = submitChallengeAnswer(progress, challenge.id, wrongOption, "2026-01-01");
    expect(result.correct).toBe(false);
    expect(result.xpEarned).toBe(0);
    expect(result.gemsEarned).toBe(0);
    expect(result.progress).toEqual(progress);
  });

  it("selects daily challenge deterministically and grants daily bonus once per day", () => {
    const d1 = getDailyChallenge("2026-12-07");
    const d2 = getDailyChallenge("2026-12-07");
    expect(d1.id).toBe(d2.id);

    const progress = createDefaultProgress();
    const res = submitChallengeAnswer(progress, d1.id, d1.correctAnswer, "2026-12-07");
    expect(res.isDaily).toBe(true);
    expect(res.xpEarned).toBe(Math.round(d1.xpReward * 1.5));
    expect(res.gemsEarned).toBe(d1.gemReward + DAILY_BONUS_GEMS);
    expect(res.progress.dailyCompletedDate).toBe("2026-12-07");
    expect(res.progress.dailyStreak).toBe(1);
  });

  it("handles contextual hints without ever producing negative XP or Gems", () => {
    let progress = createDefaultProgress(); // 0 gems
    const challenge = CHALLENGES[0];

    const h1 = revealChallengeHint(progress, challenge.id);
    expect(h1.revealed).toBe(true);
    expect(h1.tip).toBe(challenge.tips[0]);
    expect(h1.gemsSpent).toBe(0);
    expect(h1.progress.gems).toBe(0);
    progress = h1.progress;

    // With 20 gems, revealing a hint spends HINT_GEM_COST
    progress = { ...progress, gems: 20 };
    const h2 = revealChallengeHint(progress, challenge.id);
    expect(h2.revealed).toBe(true);
    expect(h2.gemsSpent).toBe(HINT_GEM_COST);
    expect(h2.progress.gems).toBe(20 - HINT_GEM_COST);

    // Solving after 2 hints reduces XP by 20%
    const sub = submitChallengeAnswer(h2.progress, challenge.id, challenge.correctAnswer, "2026-01-02");
    const expectedBase = challenge.id === getDailyChallenge("2026-01-02").id
      ? Math.round(Math.round(challenge.xpReward * 0.8) * 1.5)
      : Math.round(challenge.xpReward * 0.8);
    expect(sub.xpEarned).toBe(expectedBase);
    expect(sub.progress.xp).toBeGreaterThanOrEqual(0);
    expect(sub.progress.gems).toBeGreaterThanOrEqual(0);

    // Hints on already-completed challenges cost 0 Gems
    const completedHintChallenge = CHALLENGES[1];
    const solved = submitChallengeAnswer(
      { ...sub.progress, gems: 50 },
      completedHintChallenge.id,
      completedHintChallenge.correctAnswer,
      "2026-01-02"
    );
    const freeHint = revealChallengeHint(solved.progress, completedHintChallenge.id);
    expect(freeHint.revealed).toBe(true);
    expect(freeHint.gemsSpent).toBe(0);
    expect(freeHint.progress.gems).toBe(solved.progress.gems);
  });

  it("unlocks badges based on actual completion and XP", () => {
    let progress = createDefaultProgress();
    const beginners = CHALLENGES.filter((c) => c.difficulty === "beginner");

    for (const c of beginners) {
      const res = submitChallengeAnswer(progress, c.id, c.correctAnswer, "2026-01-01");
      progress = res.progress;
    }

    expect(progress.unlockedBadgeIds).toContain("first_solve");
    expect(progress.unlockedBadgeIds).toContain("beginner_master");
    expect(BADGES.some((b) => b.id === "beginner_master")).toBe(true);
    expect(calculateLevel(progress.xp)).toBeGreaterThanOrEqual(2);
  });

  it("safely loads, saves, and recovers from missing or corrupted localStorage", () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };

    // Missing data -> default
    expect(loadGameProgress(mockStorage)).toEqual(createDefaultProgress());

    // Corrupted JSON -> default
    store.set(GAME_STORAGE_KEY, "{not-valid-json");
    expect(loadGameProgress(mockStorage)).toEqual(createDefaultProgress());

    // Wrong version -> default
    store.set(GAME_STORAGE_KEY, JSON.stringify({ version: 999, xp: 500 }));
    expect(loadGameProgress(mockStorage)).toEqual(createDefaultProgress());

    // Valid save & reload
    const saved = { ...createDefaultProgress(), version: GAME_STORAGE_VERSION, xp: 250, gems: 40 };
    saveGameProgress(saved, mockStorage);
    expect(loadGameProgress(mockStorage)).toEqual(saved);
  });
});
