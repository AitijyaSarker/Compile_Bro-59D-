import type { AlgorithmStep } from "../../algorithms";

interface ArrayVisualizerProps {
  step: AlgorithmStep;
  target?: number | null;
}

interface BarVisualState {
  barClass: string;
  tag: string | null;
  dimmed: boolean;
}

function getBarVisualState(step: AlgorithmStep, idx: number): BarVisualState {
  if (step.foundIndex === idx) {
    return {
      barClass: "bg-[#3fb950] border-[#7ee787] ring-2 ring-[#3fb950]/50",
      tag: "FND",
      dimmed: false,
    };
  }
  if (step.swappedIndices.includes(idx)) {
    return {
      barClass: "bg-[#f85149] border-[#ff7b72] ring-2 ring-[#f85149]/40",
      tag: "SWP",
      dimmed: false,
    };
  }
  if (step.writtenIndices.includes(idx)) {
    return {
      barClass: "bg-[#d29922] border-[#ffa657] ring-2 ring-[#ffa657]/40",
      tag: "WRT",
      dimmed: false,
    };
  }
  if (step.comparedIndices.includes(idx)) {
    return {
      barClass: "bg-[#d29922] border-[#e3b341]",
      tag: "CMP",
      dimmed: false,
    };
  }
  if (step.pivotIndex === idx) {
    return {
      barClass: "bg-[#a371f7] border-[#d2a8ff]",
      tag: "PIV",
      dimmed: false,
    };
  }
  if (step.midIndex === idx) {
    return {
      barClass: "bg-[#39c5cf] border-[#76e3ea]",
      tag: "MID",
      dimmed: false,
    };
  }
  if (step.activeIndices.includes(idx)) {
    return {
      barClass: "bg-[#58a6ff] border-[#79c0ff] ring-2 ring-[#58a6ff]/40",
      tag: "SEL",
      dimmed: false,
    };
  }
  if (step.sortedIndices.includes(idx)) {
    return {
      barClass: "bg-[#238636] border-[#3fb950]",
      tag: "DONE",
      dimmed: false,
    };
  }
  if (step.checkedIndices.includes(idx)) {
    return {
      barClass: "bg-[#21262d] border-[#30363d]",
      tag: "CHK",
      dimmed: true,
    };
  }
  return {
    barClass: "bg-[#1f6feb]/80 border-[#388bfd]",
    tag: null,
    dimmed: false,
  };
}

export function ArrayVisualizer({ step, target }: ArrayVisualizerProps) {
  const { array, auxValues, subarrayRange, searchRange } = step;

  const minVal = array.length > 0 ? Math.min(...array) : 0;
  const maxVal = array.length > 0 ? Math.max(...array) : 1;
  const span = Math.max(1, maxVal - minVal);

  const activeRange = searchRange ?? subarrayRange;

  return (
    <div className="space-y-3 rounded-lg border border-[#30363d] bg-[#0d1117] p-4">
      {/* Legend & Range Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8b949e]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#58a6ff]" /> Active (SEL)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#d29922]" /> Compare (CMP)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#f85149]" /> Swap (SWP)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#238636]" /> Sorted / Found
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono">
          {target !== undefined && target !== null && (
            <span className="rounded border border-[#30363d] bg-[#161b22] px-2 py-0.5 text-[#79c0ff]">
              Target: {target}
            </span>
          )}
          {activeRange && (
            <span className="rounded border border-[#30363d] bg-[#161b22] px-2 py-0.5 text-[#d2a8ff]">
              Range [{activeRange[0]}..{activeRange[1]}]
            </span>
          )}
        </div>
      </div>

      {/* Bar Chart Area */}
      {array.length === 0 ? (
        <div className="flex h-48 items-center justify-center rounded border border-dashed border-[#30363d] text-xs text-[#8b949e]">
          Array is empty. Enter values or generate a random array to visualize.
        </div>
      ) : (
        <div
          aria-label="Array visualization"
          className="flex h-52 items-end gap-1.5 overflow-x-auto rounded border border-[#21262d] bg-[#161b22]/50 px-3 pb-2 pt-6"
        >
          {array.map((val, idx) => {
            const visual = getBarVisualState(step, idx);
            const normalizedPct =
              maxVal === minVal ? 65 : Math.round(((val - minVal) / span) * 72 + 22);
            const inRange =
              activeRange !== null && idx >= activeRange[0] && idx <= activeRange[1];

            return (
              <div
                key={idx}
                className={`flex min-w-[26px] flex-1 flex-col items-center justify-end ${
                  visual.dimmed ? "opacity-45" : "opacity-100"
                }`}
                style={{ height: "100%" }}
              >
                {/* Tag */}
                <span className="mb-1 h-4 font-mono text-[9px] font-bold tracking-tight text-[#f0f6fc]">
                  {visual.tag ?? ""}
                </span>

                {/* Numeric Value */}
                <span className="mb-1 font-mono text-[11px] font-semibold text-[#e6edf3]">
                  {val}
                </span>

                {/* Vertical Bar */}
                <div
                  data-testid={`array-bar-${idx}`}
                  data-state={visual.tag ?? "DEFAULT"}
                  className={`w-full max-w-[44px] rounded-t border transition-all duration-200 ease-out motion-reduce:transition-none ${visual.barClass} ${
                    inRange ? "shadow-[0_0_0_1px_rgba(210,168,255,0.45)]" : ""
                  }`}
                  style={{ height: `${normalizedPct}%` }}
                />

                {/* Index Label */}
                <span className="mt-1 font-mono text-[10px] text-[#6e7681]">{idx}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Auxiliary / Held Values (Merge Sort Left/Right, Insertion Sort Key) */}
      {auxValues.length > 0 && (
        <div
          aria-label="Auxiliary temporary values"
          className="flex flex-wrap items-center gap-2 rounded border border-[#30363d] bg-[#161b22] px-3 py-2 text-xs"
        >
          <span className="font-medium text-[#8b949e]">Held / Buffer Values:</span>
          {auxValues.map((aux, i) => (
            <span
              key={`${aux.label}-${i}`}
              className="inline-flex items-center gap-1.5 rounded border border-[#a371f7]/40 bg-[#a371f7]/10 px-2 py-0.5 font-mono text-xs text-[#d2a8ff]"
            >
              <span>{aux.label}:</span>
              <strong className="text-[#f0f6fc]">{aux.value}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
