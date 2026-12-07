import type { GameProgress } from "./types";

export const GAME_STORAGE_KEY = "compilebro_game_v1";
export const GAME_STORAGE_VERSION = 1;

export function createDefaultProgress(): GameProgress {
  return {
    version: GAME_STORAGE_VERSION,
    xp: 0,
    gems: 0,
    completedChallengeIds: [],
    unlockedBadgeIds: [],
    dailyCompletedDate: null,
    dailyStreak: 0,
    hintsUsedByChallenge: {},
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function sanitizeHintsMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
      result[k] = Math.floor(v);
    }
  }
  return result;
}

export function loadGameProgress(storage?: Pick<Storage, "getItem">): GameProgress {
  const targetStorage =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!targetStorage) {
    return createDefaultProgress();
  }

  try {
    const raw = targetStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) {
      return createDefaultProgress();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return createDefaultProgress();
    }

    const record = parsed as Record<string, unknown>;
    if (record.version !== GAME_STORAGE_VERSION) {
      return createDefaultProgress();
    }

    const xp = typeof record.xp === "number" && Number.isFinite(record.xp) && record.xp >= 0
      ? Math.floor(record.xp)
      : 0;
    const gems = typeof record.gems === "number" && Number.isFinite(record.gems) && record.gems >= 0
      ? Math.floor(record.gems)
      : 0;
    const dailyStreak =
      typeof record.dailyStreak === "number" && Number.isFinite(record.dailyStreak) && record.dailyStreak >= 0
        ? Math.floor(record.dailyStreak)
        : 0;

    return {
      version: GAME_STORAGE_VERSION,
      xp,
      gems,
      completedChallengeIds: isStringArray(record.completedChallengeIds)
        ? [...new Set(record.completedChallengeIds)]
        : [],
      unlockedBadgeIds: isStringArray(record.unlockedBadgeIds)
        ? [...new Set(record.unlockedBadgeIds)]
        : [],
      dailyCompletedDate:
        typeof record.dailyCompletedDate === "string" ? record.dailyCompletedDate : null,
      dailyStreak,
      hintsUsedByChallenge: sanitizeHintsMap(record.hintsUsedByChallenge),
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveGameProgress(
  progress: GameProgress,
  storage?: Pick<Storage, "setItem">
): void {
  const targetStorage =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!targetStorage) {
    return;
  }

  try {
    targetStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota/storage errors safely
  }
}
