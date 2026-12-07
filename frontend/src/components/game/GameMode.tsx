import { useMemo, useState } from "react";
import { Flame, Gem, Sparkles, Trophy } from "lucide-react";
import { CHALLENGES } from "../../game/challenges";
import {
  calculateLevel,
  getDailyChallenge,
  getTodayDateKey,
  revealChallengeHint,
  submitChallengeAnswer,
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
        <div className="flex items-center gap-3 rounded-lg border border-[#30363d] bg-[#161b22] p-3.5">
          <Trophy className="h-5 w-5 text-[#58a6ff]" />
          <div>
            <p className="text-[11px] text-[#8b949e]">Level</p>
            <p className="text-base font-bold text-[#f0f6fc]" data-testid="game-level">
              Level {level}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-[#30363d] bg-[#161b22] p-3.5">
          <Sparkles className="h-5 w-5 text-[#58a6ff]" />
          <div>
            <p className="text-[11px] text-[#8b949e]">Total XP</p>
            <p className="text-base font-bold text-[#f0f6fc]" data-testid="game-xp">
              {progress.xp} XP
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-[#30363d] bg-[#161b22] p-3.5">
          <Gem className="h-5 w-5 text-[#d29922]" />
          <div>
            <p className="text-[11px] text-[#8b949e]">Gems</p>
            <p className="text-base font-bold text-[#f0f6fc]" data-testid="game-gems">
              {progress.gems}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-[#30363d] bg-[#161b22] p-3.5">
          <Flame className="h-5 w-5 text-[#ff7b72]" />
          <div>
            <p className="text-[11px] text-[#8b949e]">Daily Streak</p>
            <p className="text-base font-bold text-[#f0f6fc]" data-testid="game-streak">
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
            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#d29922]/50 bg-[#d29922]/10 p-4"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#d29922]">
                <Flame className="h-4 w-4" />
                <span>Daily Challenge ({todayKey})</span>
              </div>
              <h2 className="mt-1 text-base font-semibold text-[#f0f6fc]">
                {dailyChallenge.title}
              </h2>
              <p className="mt-0.5 text-xs text-[#e6edf3]">
                Complete today&apos;s featured challenge for +50% XP and +15 bonus Gems.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectChallenge(dailyChallenge)}
              className="rounded-md bg-[#1f6feb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#388bfd]"
            >
              {completedSet.has(dailyChallenge.id) ? "Review Daily" : "Play Daily"}
            </button>
          </section>

          {/* Difficulty Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Difficulty filter"
              className="flex flex-wrap gap-1.5 rounded-md border border-[#30363d] bg-[#161b22] p-1 text-xs"
            >
              {(["all", "beginner", "intermediate", "advanced"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`rounded px-3 py-1 font-medium capitalize transition-colors ${
                    filter === item
                      ? "bg-[#1f6feb] text-white"
                      : "text-[#8b949e] hover:text-[#e6edf3]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <span className="text-xs text-[#8b949e]">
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
