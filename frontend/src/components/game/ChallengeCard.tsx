import { CheckCircle2, Flame, Gem, Sparkles } from "lucide-react";
import type { Challenge } from "../../game/types";

interface ChallengeCardProps {
  challenge: Challenge;
  completed: boolean;
  isDaily: boolean;
  onSelect: (challenge: Challenge) => void;
}

const DIFFICULTY_STYLES: Record<Challenge["difficulty"], string> = {
  beginner: "border-[#10b981]/35 bg-[#10b981]/12 text-[#6ee7b7]",
  intermediate: "border-[#f59e0b]/35 bg-[#f59e0b]/12 text-[#fcd34d]",
  advanced: "border-[#ef4444]/35 bg-[#ef4444]/12 text-[#fca5a5]",
};

export function ChallengeCard({
  challenge,
  completed,
  isDaily,
  onSelect,
}: ChallengeCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(challenge)}
      className="cb-panel cb-focus-ring group flex flex-col justify-between rounded-xl p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#3b82f6]/50 hover:bg-[#161b26]"
    >
      <div>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${DIFFICULTY_STYLES[challenge.difficulty]}`}
          >
            {challenge.difficulty}
          </span>
          <div className="flex items-center gap-1.5">
            {isDaily && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#f59e0b]/35 bg-[#f59e0b]/12 px-2 py-0.5 text-[11px] font-medium text-[#fcd34d]">
                <Flame className="h-3 w-3" />
                Daily
              </span>
            )}
            {completed && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6ee7b7]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Solved
              </span>
            )}
          </div>
        </div>

        <h3 className="text-sm font-semibold text-white transition-colors group-hover:text-[#93c5fd]">
          {challenge.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#9ca3af]">
          {challenge.prompt}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
        <span className="rounded-md border border-white/[0.08] bg-[#090b10] px-2 py-0.5 font-mono text-[11px] text-[#9ca3af]">
          {challenge.algorithmId}
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 font-medium text-[#60a5fa]">
            <Sparkles className="h-3.5 w-3.5" />
            {challenge.xpReward} XP
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#fbbf24]">
            <Gem className="h-3.5 w-3.5" />
            {challenge.gemReward}
          </span>
        </div>
      </div>
    </button>
  );
}
