import type { AlgorithmId } from "../algorithms/types";

export type Difficulty = "beginner" | "intermediate" | "advanced";

export type ChallengeKind = "predict_step" | "complexity_quiz" | "trace_output";

export interface Challenge {
  readonly id: string;
  readonly title: string;
  readonly difficulty: Difficulty;
  readonly kind: ChallengeKind;
  readonly algorithmId: AlgorithmId;
  readonly prompt: string;
  readonly input?: readonly number[];
  readonly target?: number;
  readonly options: readonly string[];
  readonly correctAnswer: string;
  readonly xpReward: number;
  readonly gemReward: number;
  readonly tips: readonly string[];
  readonly explanation: string;
}

export interface Badge {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly icon: string;
}

export interface GameProgress {
  readonly version: number;
  readonly xp: number;
  readonly gems: number;
  readonly completedChallengeIds: readonly string[];
  readonly unlockedBadgeIds: readonly string[];
  readonly dailyCompletedDate: string | null;
  readonly dailyStreak: number;
  readonly hintsUsedByChallenge: Readonly<Record<string, number>>;
}

export interface ChallengeSubmissionResult {
  readonly correct: boolean;
  readonly alreadyCompleted: boolean;
  readonly isDaily: boolean;
  readonly xpEarned: number;
  readonly gemsEarned: number;
  readonly newlyUnlockedBadges: readonly Badge[];
  readonly explanation: string;
  readonly progress: GameProgress;
}

export interface HintRevealResult {
  readonly revealed: boolean;
  readonly tip: string | null;
  readonly hintIndex: number;
  readonly totalHints: number;
  readonly gemsSpent: number;
  readonly progress: GameProgress;
}
