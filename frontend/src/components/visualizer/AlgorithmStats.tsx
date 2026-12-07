import type { AlgorithmStep } from "../../algorithms";

interface AlgorithmStatsProps {
  step: AlgorithmStep;
  totalSteps: number;
}

export function AlgorithmStats({ step, totalSteps }: AlgorithmStatsProps) {
  const progressPct = totalSteps > 1 ? Math.round((step.stepNumber / (totalSteps - 1)) * 100) : 100;

  return (
    <div className="cb-panel space-y-2.5 rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-[#3b82f6]/35 bg-[#3b82f6]/15 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#93c5fd]">
            {step.operation}
          </span>
          <span className="font-mono text-xs text-[#9ca3af]">
            Step <strong className="text-white">{step.stepNumber + 1}</strong> / {totalSteps}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <span className="text-[#9ca3af]">
            Comparisons: <strong className="text-[#fcd34d]">{step.comparisons}</strong>
          </span>
          <span className="text-[#9ca3af]">
            Swaps: <strong className="text-[#fca5a5]">{step.swaps}</strong>
          </span>
          <span className="text-[#9ca3af]">
            Writes: <strong className="text-[#fdba74]">{step.writes}</strong>
          </span>
        </div>
      </div>

      <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#3b82f6] to-[#06b6d4] transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <p
        aria-live="polite"
        className="rounded-lg border border-white/[0.06] bg-[#090b10]/80 px-3 py-2 text-xs leading-relaxed text-[#f3f4f6]"
      >
        {step.explanation}
      </p>
    </div>
  );
}
