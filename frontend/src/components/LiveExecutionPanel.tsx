import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  Terminal,
} from "lucide-react";
import type { ExecutionTrace } from "../interpreter/types";

interface LiveExecutionPanelProps {
  trace: ExecutionTrace | null;
  isAnalyzing: boolean;
  isStale: boolean;
  hasErrors: boolean;
  isEmptySource: boolean;
}

const SPEED_OPTIONS = [
  { label: "0.25x", ms: 1200 },
  { label: "0.5x", ms: 800 },
  { label: "1x", ms: 450 },
  { label: "2x", ms: 200 },
  { label: "4x", ms: 90 },
];

export function LiveExecutionPanel({
  trace,
  isAnalyzing,
  isStale,
  hasErrors,
  isEmptySource,
}: LiveExecutionPanelProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(450);

  /* Reset playback whenever a new trace arrives or trace becomes unavailable */
  useEffect(() => {
    setIsPlaying(false);
    setStepIndex(0);
  }, [trace]);

  useEffect(() => {
    if (!isPlaying || !trace || isStale) return;
    if (stepIndex >= trace.steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, trace.steps.length - 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isStale, speedMs, stepIndex, trace]);

  if (isEmptySource) {
    return (
      <div className="rounded border border-dashed border-[#30363d] bg-[#0d1117] p-4 text-center text-xs text-[#8b949e]">
        Type mini-language statements in the editor to see live AST structure and execution steps.
      </div>
    );
  }

  if (hasErrors) {
    return (
      <div
        role="status"
        className="flex items-start gap-2 rounded border border-[#d29922]/40 bg-[#d29922]/10 p-3 text-xs text-[#e3b341]"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold text-[#f0f6fc]">Execution Preview Unavailable</p>
          <p className="mt-0.5">
            Finish typing or fix lexical, syntax, and semantic errors to generate a valid execution
            trace.
          </p>
        </div>
      </div>
    );
  }

  if (!trace) {
    return (
      <div className="rounded border border-[#30363d] bg-[#0d1117] p-4 text-center text-xs text-[#8b949e]">
        {isAnalyzing ? "Analyzing source code..." : "Waiting for analysis..."}
      </div>
    );
  }

  if (trace.steps.length === 0) {
    return (
      <div className="rounded border border-[#30363d] bg-[#0d1117] p-4 text-center text-xs text-[#8b949e]">
        Program compiled cleanly with 0 executable statements.
      </div>
    );
  }

  const totalSteps = trace.steps.length;
  const safeIndex = Math.min(stepIndex, totalSteps - 1);
  const current = trace.steps[safeIndex];
  const atStart = safeIndex <= 0;
  const atEnd = safeIndex >= totalSteps - 1;

  return (
    <div className="space-y-3">
      {isStale && (
        <div
          role="status"
          className="rounded border border-[#d29922]/40 bg-[#d29922]/10 px-3 py-1.5 text-[11px] text-[#e3b341]"
        >
          Source modified — trace marked stale while live analysis updates...
        </div>
      )}

      {trace.haltedReason !== "completed" && trace.errorMessage && (
        <div
          role="alert"
          className="rounded border border-[#f85149]/40 bg-[#f85149]/10 px-3 py-2 text-xs text-[#ff7b72]"
        >
          {trace.errorMessage}
        </div>
      )}

      {/* Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#30363d] bg-[#0d1117] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-label="Execution previous step"
            onClick={() => {
              setIsPlaying(false);
              setStepIndex((p) => Math.max(0, p - 1));
            }}
            disabled={atStart || isPlaying || isStale}
            className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#161b22] px-2 py-1 text-[11px] text-[#c9d1d9] disabled:opacity-40"
          >
            <ChevronLeft className="h-3 w-3" />
            Prev
          </button>
          <button
            type="button"
            aria-label={isPlaying ? "Execution pause" : "Execution play"}
            onClick={() => setIsPlaying((p) => !p)}
            disabled={(!isPlaying && atEnd) || isStale}
            className="inline-flex items-center gap-1 rounded bg-[#238636] px-2.5 py-1 text-[11px] font-semibold text-white disabled:bg-[#21262d] disabled:text-[#8b949e]"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {isPlaying ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            aria-label="Execution next step"
            onClick={() => {
              setIsPlaying(false);
              setStepIndex((p) => Math.min(totalSteps - 1, p + 1));
            }}
            disabled={atEnd || isPlaying || isStale}
            className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#161b22] px-2 py-1 text-[11px] text-[#c9d1d9] disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3 w-3" />
          </button>
          <button
            type="button"
            aria-label="Execution reset"
            onClick={() => {
              setIsPlaying(false);
              setStepIndex(0);
            }}
            disabled={(atStart && !isPlaying) || isStale}
            className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#161b22] px-2 py-1 text-[11px] text-[#8b949e] disabled:opacity-40"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-[#8b949e]">
          <span>
            Step <strong className="text-[#f0f6fc]">{safeIndex + 1}</strong> / {totalSteps}
          </span>
          <select
            aria-label="Execution playback speed"
            value={speedMs}
            onChange={(e) => setSpeedMs(Number(e.target.value))}
            className="rounded border border-[#30363d] bg-[#161b22] px-1.5 py-0.5 text-[11px] text-[#e6edf3]"
          >
            {SPEED_OPTIONS.map((o) => (
              <option key={o.label} value={o.ms}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Current Statement & Expression Evaluation */}
      <div className="rounded border border-[#30363d] bg-[#0d1117] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="rounded bg-[#1f6feb]/20 px-1.5 py-0.5 text-[#79c0ff]">
              Line {current.line}
            </span>
            <span className="rounded bg-[#21262d] px-1.5 py-0.5 text-[#c9d1d9]">
              {current.statementKind}
            </span>
            {current.branchTaken && (
              <span className="inline-flex items-center gap-1 rounded bg-[#a371f7]/20 px-1.5 py-0.5 text-[#d2a8ff]">
                <GitBranch className="h-3 w-3" />
                {current.branchTaken}
              </span>
            )}
          </div>
          {current.evaluatedExpr && (
            <span className="font-mono text-[11px] text-[#7ee787]">{current.evaluatedExpr}</span>
          )}
        </div>

        <p aria-live="polite" className="mt-2 text-xs text-[#e6edf3]">
          {current.description}
        </p>

        {current.exprSteps.length > 0 && (
          <div className="mt-2.5 border-t border-[#21262d] pt-2">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#8b949e]">
              Expression Evaluation Steps
            </p>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {current.exprSteps.map((es, i) => (
                <span
                  key={`${es.expr}-${i}`}
                  className="rounded border border-[#30363d] bg-[#161b22] px-2 py-0.5 text-[#c9d1d9]"
                >
                  {es.expr} → <strong className="text-[#7ee787]">{String(es.value)}</strong>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Variable Watch */}
      <div className="overflow-x-auto rounded border border-[#30363d]">
        <div className="border-b border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-[11px] font-semibold text-[#c9d1d9]">
          Variable Watch (Symbol Identity)
        </div>
        <table className="w-full text-left font-mono text-[11px]">
          <thead className="border-b border-[#21262d] bg-[#0d1117] text-[#8b949e]">
            <tr>
              <th className="px-2.5 py-1.5">ID</th>
              <th className="px-2.5 py-1.5">Name</th>
              <th className="px-2.5 py-1.5">Type</th>
              <th className="px-2.5 py-1.5">Scope</th>
              <th className="px-2.5 py-1.5">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#21262d] bg-[#0d1117]">
            {current.variables.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2.5 py-2 text-center text-[#8b949e]">
                  No variables declared yet at this step.
                </td>
              </tr>
            ) : (
              current.variables.map((v) => (
                <tr key={v.symbolId} className={v.inScope ? "" : "opacity-50"}>
                  <td className="px-2.5 py-1.5 text-[#6e7681]">#{v.symbolId}</td>
                  <td className="px-2.5 py-1.5 font-semibold text-[#f0f6fc]">{v.name}</td>
                  <td className="px-2.5 py-1.5 text-[#79c0ff]">{v.type}</td>
                  <td className="px-2.5 py-1.5 text-[#8b949e]">
                    d{v.scopeDepth} {v.inScope ? "" : "(exited)"}
                  </td>
                  <td className="px-2.5 py-1.5 text-[#7ee787]">
                    {v.initialized && v.value !== null ? String(v.value) : "uninitialized"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Program Output */}
      <div className="rounded border border-[#30363d] bg-[#0d1117] p-2.5">
        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#8b949e]">
          <Terminal className="h-3 w-3 text-[#3fb950]" />
          <span>Program Output</span>
        </div>
        <pre className="max-h-28 overflow-auto font-mono text-xs text-[#e6edf3]">
          {current.outputSoFar.length > 0 ? current.outputSoFar.join("\n") : "(no output yet)"}
        </pre>
      </div>
    </div>
  );
}
