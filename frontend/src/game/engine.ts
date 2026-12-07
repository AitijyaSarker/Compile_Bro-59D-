import { evaluateUnlockedBadges } from "./badges";
import { CHALLENGES, getChallengeById } from "./challenges";
import type {
  Challenge,
  ChallengeSubmissionResult,
  GameProgress,
  HintRevealResult,
} from "./types";

export const XP_PER_LEVEL = 200;
export const HINT_GEM_COST = 5;
export const HINT_XP_PENALTY_PER_HINT = 0.1;
export const MAX_HINT_XP_PENALTY = 0.5;
export const DAILY_BONUS_GEMS = 15;

export function calculateProjectedXp(
  baseXp: number,
  hintsUsed: number,
  isFirstDailyToday: boolean
): number {
  const safeHints = Math.max(0, Math.floor(hintsUsed));
  const hintPenaltyFactor = Math.max(
    1 - MAX_HINT_XP_PENALTY,
    1 - safeHints * HINT_XP_PENALTY_PER_HINT
  );
  const adjusted = Math.round(baseXp * hintPenaltyFactor);
  return isFirstDailyToday ? Math.round(adjusted * 1.5) : adjusted;
}

export function calculateLevel(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  return Math.floor(safeXp / XP_PER_LEVEL) + 1;
}

export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDailyChallenge(dateKey: string = getTodayDateKey()): Challenge {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return CHALLENGES[hash % CHALLENGES.length];
}

export function revealChallengeHint(
  progress: GameProgress,
  challengeId: string
): HintRevealResult {
  const challenge = getChallengeById(challengeId);
  if (!challenge) {
    throw new Error(`Unknown challenge: ${challengeId}`);
  }

  const usedCount = progress.hintsUsedByChallenge[challengeId] ?? 0;
  if (usedCount >= challenge.tips.length) {
    return {
      revealed: false,
      tip: null,
      hintIndex: usedCount,
      totalHints: challenge.tips.length,
      gemsSpent: 0,
      progress,
    };
  }

  const alreadyCompleted = progress.completedChallengeIds.includes(challengeId);
  const gemsSpent = alreadyCompleted ? 0 : Math.min(progress.gems, HINT_GEM_COST);
  const nextProgress: GameProgress = {
    ...progress,
    gems: Math.max(0, progress.gems - gemsSpent),
    hintsUsedByChallenge: {
      ...progress.hintsUsedByChallenge,
      [challengeId]: usedCount + 1,
    },
  };

  return {
    revealed: true,
    tip: challenge.tips[usedCount],
    hintIndex: usedCount + 1,
    totalHints: challenge.tips.length,
    gemsSpent,
    progress: nextProgress,
  };
}

export function submitChallengeAnswer(
  progress: GameProgress,
  challengeId: string,
  selectedAnswer: string,
  dateKey: string = getTodayDateKey()
): ChallengeSubmissionResult {
  const challenge = getChallengeById(challengeId);
  if (!challenge) {
    throw new Error(`Unknown challenge: ${challengeId}`);
  }

  const alreadyCompleted = progress.completedChallengeIds.includes(challengeId);
  const dailyChallenge = getDailyChallenge(dateKey);
  const isDaily = dailyChallenge.id === challengeId;
  const correct = selectedAnswer === challenge.correctAnswer;

  if (!correct) {
    return {
      correct: false,
      alreadyCompleted,
      isDaily,
      xpEarned: 0,
      gemsEarned: 0,
      newlyUnlockedBadges: [],
      explanation: "Incorrect answer. Review the tips and try again!",
      progress,
    };
  }

  if (alreadyCompleted) {
    return {
      correct: true,
      alreadyCompleted: true,
      isDaily,
      xpEarned: 0,
      gemsEarned: 0,
      newlyUnlockedBadges: [],
      explanation: challenge.explanation,
      progress,
    };
  }

  const hintsUsed = progress.hintsUsedByChallenge[challengeId] ?? 0;
  const isFirstDailyToday = isDaily && progress.dailyCompletedDate !== dateKey;
  const xpEarned = calculateProjectedXp(challenge.xpReward, hintsUsed, isFirstDailyToday);
  let gemsEarned = challenge.gemReward;

  if (isFirstDailyToday) {
    gemsEarned += DAILY_BONUS_GEMS;
  }

  const nextCompleted = [...progress.completedChallengeIds, challengeId];
  const candidateProgress: GameProgress = {
    ...progress,
    xp: Math.max(0, progress.xp + xpEarned),
    gems: Math.max(0, progress.gems + gemsEarned),
    completedChallengeIds: nextCompleted,
    dailyCompletedDate: isFirstDailyToday ? dateKey : progress.dailyCompletedDate,
    dailyStreak: isFirstDailyToday ? progress.dailyStreak + 1 : progress.dailyStreak,
  };

  const newlyUnlockedBadges = evaluateUnlockedBadges(candidateProgress);
  const finalProgress: GameProgress = {
    ...candidateProgress,
    unlockedBadgeIds: [
      ...candidateProgress.unlockedBadgeIds,
      ...newlyUnlockedBadges.map((b) => b.id),
    ],
  };

  return {
    correct: true,
    alreadyCompleted: false,
    isDaily,
    xpEarned,
    gemsEarned,
    newlyUnlockedBadges,
    explanation: challenge.explanation,
    progress: finalProgress,
  };
}
