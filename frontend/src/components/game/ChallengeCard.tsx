import { CheckCircle2, Flame, Gem, Sparkles } from "lucide-react";
import type { Challenge } from "../../game/types";

interface ChallengeCardProps {
  challenge: Challenge;
  completed: boolean;
  isDaily: boolean;
  onSelect: (challenge: Challenge) => void;
}

const DIFFICULTY_STYLES: Record<Challenge["difficulty"], string> = {
  beginner: "border-[#238636]/50 bg-[#238636]/15 text-[#3fb950]",
  intermediate: "border-[#d29922]/50 bg-[#d29922]/15 text-[#d29922]",
  advanced: "border-[#f85149]/50 bg-[#f85149]/15 text-[#ff7b72]",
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
      className="flex flex-col justify-between rounded-lg border border-[#30363d] bg-[#161b22] p-4 text-left transition-colors hover:border-[#58a6ff] hover:bg-[#1c2128]"
    >
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${DIFFICULTY_STYLES[challenge.difficulty]}`}
          >
            {challenge.difficulty}
          </span>
          <div className="flex items-center gap-1.5">
            {isDaily && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d29922]/50 bg-[#d29922]/15 px-2 py-0.5 text-[11px] font-medium text-[#d29922]">
                <Flame className="h-3 w-3" />
                Daily
              </span>
            )}
            {completed && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3fb950]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Solved
              </span>
            )}
          </div>
        </div>

        <h3 className="text-sm font-semibold text-[#f0f6fc]">{challenge.title}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-[#8b949e]">{challenge.prompt}</p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#30363d] pt-3 text-xs">
        <span className="rounded bg-[#0d1117] px-2 py-0.5 font-mono text-[11px] text-[#8b949e]">
          {challenge.algorithmId}
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 font-medium text-[#58a6ff]">
            <Sparkles className="h-3.5 w-3.5" />
            {challenge.xpReward} XP
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#d29922]">
            <Gem className="h-3.5 w-3.5" />
            {challenge.gemReward}
          </span>
        </div>
      </div>
    </button>
  );
}
