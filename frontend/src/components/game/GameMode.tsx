import { useMemo, useState } from "react";
import { Flame, Gem, Sparkles, Trophy } from "lucide-react";
import { CHALLENGES } from "../../game/challenges";
import {
  calculateLevel,
  getDailyChallenge,
  getTodayDateKey,
  revealChallengeHint,
  submitChallengeAnswer,
  XP_PER_LEVEL,
} from "../../game/engine";
import { loadGameProgress, saveGameProgress } from "../../game/storage";
import type {
  Challenge,
  ChallengeSubmissionResult,
  Difficulty,
  GameProgress,
} from "../../game/types";
import { BadgesPanel } from "./BadgesPanel";
import { ChallengeCard } from "./ChallengeCard";
import { ChallengePlayer } from "./ChallengePlayer";

type DifficultyFilter = "all" | Difficulty;

export function GameMode() {
  const [progress, setProgress] = useState<GameProgress>(() => loadGameProgress());
  const [filter, setFilter] = useState<DifficultyFilter>("all");
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ChallengeSubmissionResult | null>(null);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailyChallenge = useMemo(() => getDailyChallenge(todayKey), [todayKey]);
  const level = calculateLevel(progress.xp);
  const xpIntoLevel = progress.xp % XP_PER_LEVEL;
  const levelPct = Math.round((xpIntoLevel / XP_PER_LEVEL) * 100);
  const completedSet = useMemo(
    () => new Set(progress.completedChallengeIds),
    [progress.completedChallengeIds]
  );

  const filteredChallenges = useMemo(() => {
    if (filter === "all") return CHALLENGES;
    return CHALLENGES.filter((c) => c.difficulty === filter);
  }, [filter]);

  const activeChallenge: Challenge | undefined = useMemo(
    () => CHALLENGES.find((c) => c.id === activeChallengeId),
    [activeChallengeId]
  );

  function handleSelectChallenge(challenge: Challenge) {
    setActiveChallengeId(challenge.id);
    setLastResult(null);
  }

  function handleRevealHint(challengeId: string) {
    const result = revealChallengeHint(progress, challengeId);
    if (result.revealed) {
      setProgress(result.progress);
      saveGameProgress(result.progress);
    }
  }

  function handleSubmitAnswer(challengeId: string, selectedAnswer: string) {
    const result = submitChallengeAnswer(progress, challengeId, selectedAnswer, todayKey);
    setLastResult(result);
    if (result.progress !== progress) {
      setProgress(result.progress);
      saveGameProgress(result.progress);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
      {/* Stats Dashboard */}
      <header className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cb-panel flex flex-col justify-between gap-2 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3b82f6]/30 bg-[#3b82f6]/10 text-[#60a5fa]">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#9ca3af]">Level</p>
              <p className="text-base font-bold text-white" data-testid="game-level">
                Level {level}
              </p>
            </div>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#3b82f6] to-[#06b6d4] transition-all duration-300"
                style={{ width: `${levelPct}%` }}
              />
            </div>
            <p className="font-mono text-[10px] text-[#6b7280]">
              {xpIntoLevel} / {XP_PER_LEVEL} XP to Level {level + 1}
            </p>
          </div>
        </div>

        <div className="cb-panel flex items-center gap-3 rounded-xl p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#06b6d4]/30 bg-[#06b6d4]/10 text-[#22d3ee]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#9ca3af]">Total XP</p>
            <p className="text-base font-bold text-white" data-testid="game-xp">
              {progress.xp} XP
            </p>
          </div>
        </div>

        <div className="cb-panel flex items-center gap-3 rounded-xl p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#f59e0b]/30 bg-[#f59e0b]/10 text-[#fbbf24]">
            <Gem className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#9ca3af]">Gems</p>
            <p className="text-base font-bold text-white" data-testid="game-gems">
              {progress.gems}
            </p>
          </div>
        </div>

        <div className="cb-panel flex items-center gap-3 rounded-xl p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 text-[#a78bfa]">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#9ca3af]">Daily Streak</p>
            <p className="text-base font-bold text-white" data-testid="game-streak">
              {progress.dailyStreak} {progress.dailyStreak === 1 ? "day" : "days"}
            </p>
          </div>
        </div>
      </header>

      {activeChallenge ? (
        <ChallengePlayer
          key={activeChallenge.id}
          challenge={activeChallenge}
          completed={completedSet.has(activeChallenge.id)}
          isDaily={dailyChallenge.id === activeChallenge.id}
          isFirstDailyToday={
            dailyChallenge.id === activeChallenge.id &&
            progress.dailyCompletedDate !== todayKey
          }
          hintsRevealedCount={progress.hintsUsedByChallenge[activeChallenge.id] ?? 0}
          gemsAvailable={progress.gems}
          lastResult={lastResult}
          onBack={() => {
            setActiveChallengeId(null);
            setLastResult(null);
          }}
          onClearResult={() => setLastResult(null)}
          onRevealHint={handleRevealHint}
          onSubmitAnswer={handleSubmitAnswer}
        />
      ) : (
        <>
          {/* Daily Challenge Banner */}
          <section
            aria-label="Daily Challenge"
            className="cb-panel flex flex-wrap items-center justify-between gap-4 rounded-xl border-[#f59e0b]/35 bg-gradient-to-r from-[#f59e0b]/10 via-[#0f131b] to-[#3b82f6]/10 p-5"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#fbbf24]">
                <Flame className="h-4 w-4" />
                <span>Daily Challenge ({todayKey})</span>
              </div>
              <h2 className="mt-1 text-base font-semibold text-white">
                {dailyChallenge.title}
              </h2>
              <p className="mt-0.5 text-xs text-[#d1d5db]">
                Complete today&apos;s featured challenge for +50% XP and +15 bonus Gems.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectChallenge(dailyChallenge)}
              className="cb-focus-ring rounded-lg bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#2563eb]/25 transition-all hover:bg-[#3b82f6] active:scale-[0.98]"
            >
              {completedSet.has(dailyChallenge.id) ? "Review Daily" : "Play Daily"}
            </button>
          </section>

          {/* Difficulty Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Difficulty filter"
              className="flex flex-wrap gap-1 rounded-lg border border-white/[0.08] bg-[#0f131b] p-1 text-xs"
            >
              {(["all", "beginner", "intermediate", "advanced"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`cb-focus-ring rounded-md px-3 py-1 font-medium capitalize transition-all duration-150 ${
                    filter === item
                      ? "bg-[#2563eb] text-white shadow-sm shadow-[#2563eb]/25"
                      : "text-[#9ca3af] hover:bg-white/[0.04] hover:text-[#f3f4f6]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <span className="font-mono text-xs text-[#9ca3af]">
              {progress.completedChallengeIds.length} / {CHALLENGES.length} challenges solved
            </span>
          </div>

          {/* Challenge Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredChallenges.map((challenge) => (
              <ChallengeCard
                key={challenge.id}
                challenge={challenge}
                completed={completedSet.has(challenge.id)}
                isDaily={dailyChallenge.id === challenge.id}
                onSelect={handleSelectChallenge}
              />
            ))}
          </div>

          {/* Badges */}
          <BadgesPanel unlockedBadgeIds={progress.unlockedBadgeIds} />
        </>
      )}
    </div>
  );
}
