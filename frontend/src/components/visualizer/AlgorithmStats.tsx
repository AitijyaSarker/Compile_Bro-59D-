import type { AlgorithmStep } from "../../algorithms";

interface AlgorithmStatsProps {
  step: AlgorithmStep;
  totalSteps: number;
}

export function AlgorithmStats({ step, totalSteps }: AlgorithmStatsProps) {
  return (
    <div className="space-y-2.5 rounded-lg border border-[#30363d] bg-[#161b22] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-[#21262d] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#79c0ff]">
            {step.operation}
          </span>
          <span className="font-mono text-xs text-[#8b949e]">
            Step <strong className="text-[#f0f6fc]">{step.stepNumber + 1}</strong> / {totalSteps}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <span className="text-[#8b949e]">
            Comparisons: <strong className="text-[#e3b341]">{step.comparisons}</strong>
          </span>
          <span className="text-[#8b949e]">
            Swaps: <strong className="text-[#ff7b72]">{step.swaps}</strong>
          </span>
          <span className="text-[#8b949e]">
            Writes: <strong className="text-[#ffa657]">{step.writes}</strong>
          </span>
        </div>
      </div>

      <p
        aria-live="polite"
        className="rounded border border-[#21262d] bg-[#0d1117] px-3 py-2 text-xs leading-relaxed text-[#e6edf3]"
      >
        {step.explanation}
      </p>
    </div>
  );
}
