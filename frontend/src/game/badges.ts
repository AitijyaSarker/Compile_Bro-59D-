import { CHALLENGES } from "./challenges";
import type { Badge, GameProgress } from "./types";

export const BADGES: readonly Badge[] = Object.freeze([
  {
    id: "first_solve",
    name: "First Blood",
    description: "Complete your first coding challenge.",
    icon: "Sparkles",
  },
  {
    id: "beginner_master",
    name: "Foundation Builder",
    description: "Complete all Beginner challenges.",
    icon: "Award",
  },
  {
    id: "intermediate_master",
    name: "Algorithm Tactician",
    description: "Complete all Intermediate challenges.",
    icon: "Medal",
  },
  {
    id: "advanced_master",
    name: "Complexity Architect",
    description: "Complete all Advanced challenges.",
    icon: "Crown",
  },
  {
    id: "daily_champion",
    name: "Daily Grinder",
    description: "Complete a Daily Challenge.",
    icon: "Flame",
  },
  {
    id: "xp_500",
    name: "Rising Scholar",
    description: "Earn at least 500 XP.",
    icon: "Zap",
  },
]);

export function evaluateUnlockedBadges(progress: GameProgress): readonly Badge[] {
  const completed = new Set(progress.completedChallengeIds);
  const alreadyUnlocked = new Set(progress.unlockedBadgeIds);

  const beginnerIds = CHALLENGES.filter((c) => c.difficulty === "beginner").map((c) => c.id);
  const intermediateIds = CHALLENGES.filter((c) => c.difficulty === "intermediate").map((c) => c.id);
  const advancedIds = CHALLENGES.filter((c) => c.difficulty === "advanced").map((c) => c.id);

  const conditions: Record<string, boolean> = {
    first_solve: completed.size >= 1,
    beginner_master: beginnerIds.length > 0 && beginnerIds.every((id) => completed.has(id)),
    intermediate_master: intermediateIds.length > 0 && intermediateIds.every((id) => completed.has(id)),
    advanced_master: advancedIds.length > 0 && advancedIds.every((id) => completed.has(id)),
    daily_champion: progress.dailyCompletedDate !== null,
    xp_500: progress.xp >= 500,
  };

  return BADGES.filter((badge) => !alreadyUnlocked.has(badge.id) && conditions[badge.id]);
}
