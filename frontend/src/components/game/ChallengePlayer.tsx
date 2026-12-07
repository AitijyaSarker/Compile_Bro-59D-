import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Flame, Gem, Lightbulb, Sparkles, XCircle } from "lucide-react";
import {
  calculateProjectedXp,
  DAILY_BONUS_GEMS,
  HINT_GEM_COST,
} from "../../game/engine";
import type { Challenge, ChallengeSubmissionResult } from "../../game/types";

interface ChallengePlayerProps {
  challenge: Challenge;
  completed: boolean;
  isDaily: boolean;
  isFirstDailyToday: boolean;
  hintsRevealedCount: number;
  gemsAvailable: number;
  lastResult: ChallengeSubmissionResult | null;
  onBack: () => void;
  onClearResult: () => void;
  onRevealHint: (challengeId: string) => void;
  onSubmitAnswer: (challengeId: string, selectedAnswer: string) => void;
}

export function ChallengePlayer({
  challenge,
  completed,
  isDaily,
  isFirstDailyToday,
  hintsRevealedCount,
  gemsAvailable,
  lastResult,
  onBack,
  onClearResult,
  onRevealHint,
  onSubmitAnswer,
}: ChallengePlayerProps) {
  const [selectedOption, setSelectedOption] = useState<string>("");

  useEffect(() => {
    setSelectedOption("");
  }, [challenge.id]);

  const revealedTips = challenge.tips.slice(0, hintsRevealedCount);
  const hasMoreTips = hintsRevealedCount < challenge.tips.length;
  const projectedXp = calculateProjectedXp(
    challenge.xpReward,
    hintsRevealedCount,
    isFirstDailyToday
  );
  const projectedGems =
    challenge.gemReward + (isFirstDailyToday ? DAILY_BONUS_GEMS : 0);
  const hintCostLabel =
    completed || gemsAvailable < HINT_GEM_COST ? "Free" : `${HINT_GEM_COST} Gems`;

  function handleSelectOption(option: string) {
    setSelectedOption(option);
    if (lastResult && !lastResult.correct) {
      onClearResult();
    }
  }

  return (
    <div className="cb-panel cb-animate-in rounded-xl p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
        <button
          type="button"
          onClick={onBack}
          className="cb-focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090b10] px-3 py-1.5 text-xs font-medium text-[#e5e7eb] transition-colors hover:border-white/20 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Challenges
        </button>

        <div className="flex items-center gap-2 text-xs">
          {isDaily && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#f59e0b]/35 bg-[#f59e0b]/12 px-2.5 py-0.5 font-medium text-[#fcd34d]">
              <Flame className="h-3.5 w-3.5" />
              Daily Bonus (+50% XP, +15 Gems)
            </span>
          )}
          {completed && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#10b981]/35 bg-[#10b981]/12 px-2.5 py-0.5 font-medium text-[#6ee7b7]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Already Completed
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-white">{challenge.title}</h2>
        {!completed && (
          <div className="flex items-center gap-2 text-xs" data-testid="projected-reward">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#3b82f6]/30 bg-[#3b82f6]/10 px-2.5 py-1 text-[#93c5fd]">
              <Sparkles className="h-3.5 w-3.5" />
              {projectedXp} XP
              {hintsRevealedCount > 0 ? ` (-${Math.min(50, hintsRevealedCount * 10)}%)` : ""}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-2.5 py-1 text-[#fcd34d]">
              <Gem className="h-3.5 w-3.5" />
              {projectedGems} Gems
            </span>
          </div>
        )}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[#e5e7eb]">{challenge.prompt}</p>

      {challenge.input && (
        <div className="mt-3 rounded-lg border border-white/[0.08] bg-[#090b10] px-3.5 py-2.5 font-mono text-xs text-[#9ca3af]">
          Input: [{challenge.input.join(", ")}]
          {challenge.target !== undefined ? ` | Target: ${challenge.target}` : ""}
        </div>
      )}

      {/* Answer Options */}
      <div className="mt-5 space-y-2" role="radiogroup" aria-label="Challenge options">
        {challenge.options.map((option) => {
          const isSelected = selectedOption === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelectOption(option)}
              className={`cb-focus-ring flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-all duration-150 ${
                isSelected
                  ? "border-[#3b82f6] bg-[#2563eb]/15 text-white shadow-sm shadow-[#2563eb]/15"
                  : "border-white/[0.08] bg-[#090b10]/80 text-[#e5e7eb] hover:border-white/20 hover:bg-[#161b26]"
              }`}
            >
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={!hasMoreTips}
          onClick={() => onRevealHint(challenge.id)}
          className="cb-focus-ring inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#090b10] px-3.5 py-2 text-xs font-medium text-[#fcd34d] transition-colors hover:border-[#f59e0b]/50 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          {hasMoreTips
            ? `Use Hint (${hintsRevealedCount}/${challenge.tips.length} · ${hintCostLabel}${
                completed ? "" : ", -10% XP"
              })`
            : `All Hints Revealed (${challenge.tips.length}/${challenge.tips.length})`}
        </button>

        <button
          type="button"
          disabled={!selectedOption}
          onClick={() => onSubmitAnswer(challenge.id, selectedOption)}
          className="cb-focus-ring rounded-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#059669]/25 transition-all hover:bg-[#10b981] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Submit Answer
        </button>
      </div>

      {/* Revealed Tips */}
      {revealedTips.length > 0 && (
        <div className="mt-4 space-y-2 rounded-md border border-[#d29922]/40 bg-[#d29922]/10 p-3">
          <p className="text-xs font-semibold text-[#d29922]">Contextual Tips</p>
          {revealedTips.map((tip, idx) => (
            <p key={idx} className="text-xs text-[#e6edf3]">
              {idx + 1}. {tip}
            </p>
          ))}
        </div>
      )}

      {/* Submission Feedback */}
      {lastResult && (
        <div
          role="status"
          className={`mt-4 rounded-md border p-4 ${
            lastResult.correct
              ? "border-[#238636]/60 bg-[#238636]/15"
              : "border-[#f85149]/60 bg-[#f85149]/15"
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            {lastResult.correct ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#3fb950]" />
                <span className="text-[#3fb950]">
                  {lastResult.alreadyCompleted ? "Correct! (Already Completed)" : "Correct!"}
                </span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-[#ff7b72]" />
                <span className="text-[#ff7b72]">Incorrect Answer</span>
              </>
            )}
          </div>
          <p className="mt-1.5 text-xs text-[#e6edf3]">{lastResult.explanation}</p>

          {lastResult.correct && !lastResult.alreadyCompleted && (
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium">
              <span className="inline-flex items-center gap-1 text-[#58a6ff]">
                <Sparkles className="h-3.5 w-3.5" />+{lastResult.xpEarned} XP
              </span>
              <span className="inline-flex items-center gap-1 text-[#d29922]">
                <Gem className="h-3.5 w-3.5" />+{lastResult.gemsEarned} Gems
              </span>
              {lastResult.newlyUnlockedBadges.map((badge) => (
                <span
                  key={badge.id}
                  className="rounded-full border border-[#58a6ff]/50 bg-[#58a6ff]/15 px-2 py-0.5 text-[#58a6ff]"
                >
                  Badge Unlocked: {badge.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
