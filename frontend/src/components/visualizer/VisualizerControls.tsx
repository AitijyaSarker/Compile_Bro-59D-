import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
} from "lucide-react";

export interface SpeedOption {
  label: string;
  ms: number;
}

export const SPEED_OPTIONS: readonly SpeedOption[] = [
  { label: "0.25x", ms: 1200 },
  { label: "0.5x", ms: 800 },
  { label: "1x", ms: 450 },
  { label: "2x", ms: 220 },
  { label: "4x", ms: 100 },
];

interface VisualizerControlsProps {
  isPlaying: boolean;
  stepIndex: number;
  totalSteps: number;
  speedMs: number;
  isSearching: boolean;
  arrayInput: string;
  targetInput: string;
  validationError: string | null;
  onPlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
  onSpeedChange: (ms: number) => void;
  onArrayInputChange: (val: string) => void;
  onTargetInputChange: (val: string) => void;
  onApplyInput: () => void;
  onGenerateRandom: () => void;
}

export function VisualizerControls({
  isPlaying,
  stepIndex,
  totalSteps,
  speedMs,
  isSearching,
  arrayInput,
  targetInput,
  validationError,
  onPlayPause,
  onPrev,
  onNext,
  onReset,
  onSpeedChange,
  onArrayInputChange,
  onTargetInputChange,
  onApplyInput,
  onGenerateRandom,
}: VisualizerControlsProps) {
  const atStart = stepIndex <= 0;
  const atEnd = totalSteps === 0 || stepIndex >= totalSteps - 1;

  return (
    <div className="space-y-3 rounded-lg border border-[#30363d] bg-[#161b22] p-3.5">
      {/* Transport Controls & Speed */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onPrev}
            disabled={atStart || isPlaying}
            aria-label="Previous step"
            className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 text-xs font-medium text-[#c9d1d9] hover:border-[#8b949e] hover:text-[#f0f6fc] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>

          <button
            type="button"
            onClick={onPlayPause}
            disabled={!isPlaying && atEnd}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="inline-flex items-center gap-1.5 rounded bg-[#238636] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2ea043] disabled:cursor-not-allowed disabled:bg-[#21262d] disabled:text-[#8b949e]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Play
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={atEnd || isPlaying}
            aria-label="Next step"
            className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 text-xs font-medium text-[#c9d1d9] hover:border-[#8b949e] hover:text-[#f0f6fc] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={atStart && !isPlaying}
            aria-label="Reset"
            className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 text-xs font-medium text-[#8b949e] hover:border-[#8b949e] hover:text-[#e6edf3] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="speed-select" className="text-xs text-[#8b949e]">
            Speed:
          </label>
          <select
            id="speed-select"
            aria-label="Playback speed"
            value={speedMs}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="rounded border border-[#30363d] bg-[#0d1117] px-2 py-1 text-xs font-mono text-[#e6edf3] focus:border-[#58a6ff] focus:outline-none"
          >
            {SPEED_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.ms}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Custom Array & Target Input */}
      <div className="flex flex-wrap items-end gap-2 border-t border-[#30363d] pt-3">
        <div className="min-w-[180px] flex-1">
          <label htmlFor="array-input" className="mb-1 block text-[11px] font-medium text-[#8b949e]">
            Array (comma or space separated integers)
          </label>
          <input
            id="array-input"
            type="text"
            value={arrayInput}
            onChange={(e) => onArrayInputChange(e.target.value)}
            placeholder="e.g. 8, 3, 12, 5, -2"
            className="w-full rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 font-mono text-xs text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
          />
        </div>

        {isSearching && (
          <div className="w-28">
            <label
              htmlFor="target-input"
              className="mb-1 block text-[11px] font-medium text-[#8b949e]"
            >
              Target
            </label>
            <input
              id="target-input"
              type="text"
              value={targetInput}
              onChange={(e) => onTargetInputChange(e.target.value)}
              placeholder="e.g. 12"
              className="w-full rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 font-mono text-xs text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
            />
          </div>
        )}

        <button
          type="button"
          onClick={onApplyInput}
          className="rounded border border-[#1f6feb] bg-[#1f6feb]/20 px-3 py-1.5 text-xs font-medium text-[#79c0ff] hover:bg-[#1f6feb]/30"
        >
          Apply
        </button>

        <button
          type="button"
          onClick={onGenerateRandom}
          className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 text-xs font-medium text-[#c9d1d9] hover:border-[#8b949e] hover:text-[#f0f6fc]"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Random
        </button>
      </div>

      {/* Validation Error */}
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded border border-[#f85149]/40 bg-[#f85149]/10 px-3 py-2 text-xs text-[#ff7b72]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
}
