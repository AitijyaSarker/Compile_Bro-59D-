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
      <div className="cb-animate-in rounded-xl border border-dashed border-white/10 bg-[#090b10]/70 p-6 text-center text-xs text-[#9ca3af]">
        Type mini-language statements in the editor to see live AST structure and execution steps.
      </div>
    );
  }

  if (hasErrors) {
    return (
      <div
        role="status"
        className="cb-animate-in flex items-start gap-2.5 rounded-xl border border-[#f59e0b]/35 bg-[#f59e0b]/10 p-3.5 text-xs text-[#fcd34d]"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold text-[#fef3c7]">Execution Preview Unavailable</p>
          <p className="mt-0.5 text-[#fcd34d]/90">
            Finish typing or fix lexical, syntax, and semantic errors to generate a valid execution
            trace.
          </p>
        </div>
      </div>
    );
  }

  if (!trace) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#090b10]/70 p-5 text-center text-xs text-[#9ca3af]">
        {isAnalyzing ? "Analyzing source code..." : "Waiting for analysis..."}
      </div>
    );
  }

  if (trace.steps.length === 0) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#090b10]/70 p-5 text-center text-xs text-[#9ca3af]">
        Program compiled cleanly with 0 executable statements.
      </div>
    );
  }

  const totalSteps = trace.steps.length;
  const safeIndex = Math.min(stepIndex, totalSteps - 1);
  const current = trace.steps[safeIndex];
  const atStart = safeIndex <= 0;
  const atEnd = safeIndex >= totalSteps - 1;
  const progressPct = totalSteps > 1 ? Math.round((safeIndex / (totalSteps - 1)) * 100) : 100;

  return (
    <div className="space-y-3">
      {isStale && (
        <div
          role="status"
          className="rounded-lg border border-[#f59e0b]/35 bg-[#f59e0b]/10 px-3 py-1.5 text-[11px] text-[#fcd34d]"
        >
          Source modified — trace marked stale while live analysis updates...
        </div>
      )}

      {trace.haltedReason !== "completed" && trace.errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-[#ef4444]/35 bg-[#ef4444]/10 px-3 py-2 text-xs text-[#fca5a5]"
        >
          {trace.errorMessage}
        </div>
      )}

      {/* Playback Controls + Timeline Bar */}
      <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#090b10]/80 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-label="Execution previous step"
              onClick={() => {
                setIsPlaying(false);
                setStepIndex((p) => Math.max(0, p - 1));
              }}
              disabled={atStart || isPlaying || isStale}
              className="cb-focus-ring inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#161b26] px-2.5 py-1 text-[11px] font-medium text-[#e5e7eb] transition-colors hover:border-white/20 disabled:opacity-40"
            >
              <ChevronLeft className="h-3 w-3" />
              Prev
            </button>
            <button
              type="button"
              aria-label={isPlaying ? "Execution pause" : "Execution play"}
              onClick={() => setIsPlaying((p) => !p)}
              disabled={(!isPlaying && atEnd) || isStale}
              className="cb-focus-ring inline-flex items-center gap-1 rounded-md bg-[#059669] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#10b981] disabled:bg-white/10 disabled:text-[#6b7280]"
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
              className="cb-focus-ring inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#161b26] px-2.5 py-1 text-[11px] font-medium text-[#e5e7eb] transition-colors hover:border-white/20 disabled:opacity-40"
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
              className="cb-focus-ring inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#161b26] px-2.5 py-1 text-[11px] font-medium text-[#9ca3af] transition-colors hover:text-[#f3f4f6] disabled:opacity-40"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] text-[#9ca3af]">
            <span>
              Step <strong className="text-white">{safeIndex + 1}</strong> / {totalSteps}
            </span>
            <select
              aria-label="Execution playback speed"
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="cb-focus-ring rounded-md border border-white/10 bg-[#161b26] px-2 py-0.5 text-[11px] text-[#f3f4f6]"
            >
              {SPEED_OPTIONS.map((o) => (
                <option key={o.label} value={o.ms}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#3b82f6] to-[#06b6d4] transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Current Statement & Expression Evaluation */}
      <div className="rounded-xl border border-white/[0.08] bg-[#090b10]/80 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="rounded-md border border-[#3b82f6]/35 bg-[#3b82f6]/15 px-2 py-0.5 text-[#93c5fd]">
              Line {current.line}
            </span>
            <span className="rounded-md border border-white/10 bg-[#161b26] px-2 py-0.5 text-[#e5e7eb]">
              {current.statementKind}
            </span>
            {current.branchTaken && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#8b5cf6]/35 bg-[#8b5cf6]/15 px-2 py-0.5 text-[#c4b5fd]">
                <GitBranch className="h-3 w-3" />
                {current.branchTaken}
              </span>
            )}
          </div>
          {current.evaluatedExpr && (
            <span className="rounded-md bg-[#10b981]/10 px-2 py-0.5 font-mono text-[11px] text-[#6ee7b7]">
              {current.evaluatedExpr}
            </span>
          )}
        </div>

        <p aria-live="polite" className="mt-2.5 text-xs leading-relaxed text-[#f3f4f6]">
          {current.description}
        </p>

        {current.exprSteps.length > 0 && (
          <div className="mt-3 border-t border-white/[0.06] pt-2.5">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              Expression Evaluation Steps
            </p>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {current.exprSteps.map((es, i) => (
                <span
                  key={`${es.expr}-${i}`}
                  className="rounded-md border border-white/10 bg-[#161b26] px-2 py-0.5 text-[#e5e7eb]"
                >
                  {es.expr} → <strong className="text-[#6ee7b7]">{String(es.value)}</strong>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Variable Watch */}
      <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
        <div className="border-b border-white/[0.08] bg-[#161b26]/70 px-3 py-2 text-[11px] font-semibold text-[#e5e7eb]">
          Variable Watch (Symbol Identity)
        </div>
        <table className="w-full text-left font-mono text-[11px]">
          <thead className="border-b border-white/[0.06] bg-[#090b10] text-[#9ca3af]">
            <tr>
              <th className="px-2.5 py-1.5">ID</th>
              <th className="px-2.5 py-1.5">Name</th>
              <th className="px-2.5 py-1.5">Type</th>
              <th className="px-2.5 py-1.5">Scope</th>
              <th className="px-2.5 py-1.5">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05] bg-[#090b10]/70">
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
