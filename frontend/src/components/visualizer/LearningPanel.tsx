import { useState } from "react";
import { BookOpen, Code2, Gauge } from "lucide-react";
import type { AlgorithmMetadata } from "../../algorithms";
import { PseudocodeViewer } from "./PseudocodeViewer";

type LearningTab = "overview" | "pseudocode" | "complexity";

interface LearningPanelProps {
  metadata: AlgorithmMetadata;
  activePseudocodeLine: number | null;
}

export function LearningPanel({ metadata, activePseudocodeLine }: LearningPanelProps) {
  const [tab, setTab] = useState<LearningTab>("overview");

  return (
    <aside
      aria-label="Algorithm Learning Panel"
      className="flex flex-col rounded-lg border border-[#30363d] bg-[#161b22]"
    >
      <div className="border-b border-[#30363d] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#f0f6fc]">{metadata.name}</h2>
          <span className="rounded border border-[#30363d] bg-[#0d1117] px-2 py-0.5 text-[10px] font-medium uppercase text-[#8b949e]">
            {metadata.category}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#8b949e]">{metadata.shortDescription}</p>
      </div>

      {/* Learning Panel Tabs */}
      <div
        role="tablist"
        aria-label="Learning sections"
        className="flex gap-1 border-b border-[#30363d] px-3 pt-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "overview"}
          onClick={() => setTab("overview")}
          className={`flex items-center gap-1.5 border-b-2 px-2.5 pb-2 text-xs font-medium ${
            tab === "overview"
              ? "border-[#58a6ff] text-[#f0f6fc]"
              : "border-transparent text-[#8b949e] hover:text-[#e6edf3]"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "pseudocode"}
          onClick={() => setTab("pseudocode")}
          className={`flex items-center gap-1.5 border-b-2 px-2.5 pb-2 text-xs font-medium ${
            tab === "pseudocode"
              ? "border-[#58a6ff] text-[#f0f6fc]"
              : "border-transparent text-[#8b949e] hover:text-[#e6edf3]"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Pseudocode
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "complexity"}
          onClick={() => setTab("complexity")}
          className={`flex items-center gap-1.5 border-b-2 px-2.5 pb-2 text-xs font-medium ${
            tab === "complexity"
              ? "border-[#58a6ff] text-[#f0f6fc]"
              : "border-transparent text-[#8b949e] hover:text-[#e6edf3]"
          }`}
        >
          <Gauge className="h-3.5 w-3.5" />
          Complexity
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-auto p-4 text-xs leading-relaxed">
        {tab === "overview" && (
          <>
            <div>
              <h3 className="mb-1 font-semibold text-[#f0f6fc]">Introduction</h3>
              <p className="text-[#c9d1d9]">{metadata.introduction}</p>
            </div>

            <div>
              <h3 className="mb-1.5 font-semibold text-[#f0f6fc]">How It Works</h3>
              <ol className="list-inside list-decimal space-y-1 text-[#c9d1d9]">
                {metadata.howItWorks.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="rounded border border-[#30363d] bg-[#0d1117] p-3">
              <h3 className="mb-1 font-semibold text-[#79c0ff]">Worked Example</h3>
              <p className="font-mono text-[11px] text-[#e6edf3]">
                Input: [{metadata.example.input.join(", ")}]
                {metadata.example.target !== undefined ? `, Target: ${metadata.example.target}` : ""}
              </p>
              <p className="font-mono text-[11px] text-[#7ee787]">
                Result: {metadata.example.output}
              </p>
              <p className="mt-1.5 text-[#8b949e]">{metadata.example.walkthrough}</p>
            </div>

            <div className="rounded border border-[#1f6feb]/40 bg-[#1f6feb]/10 p-3">
              <h3 className="mb-0.5 font-semibold text-[#79c0ff]">Key Takeaway</h3>
              <p className="text-[#e6edf3]">{metadata.keyTakeaway}</p>
            </div>
          </>
        )}

        {tab === "pseudocode" && (
          <div className="space-y-2">
            <p className="text-[11px] text-[#8b949e]">
              Active line highlights automatically as you step through the algorithm.
            </p>
            <PseudocodeViewer lines={metadata.pseudocode} activeLine={activePseudocodeLine} />
          </div>
        )}

        {tab === "complexity" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="rounded border border-[#30363d] bg-[#0d1117] p-2.5">
                <span className="block text-[10px] text-[#8b949e]">Best Time</span>
                <strong className="text-[#7ee787]">{metadata.timeComplexity.best}</strong>
              </div>
              <div className="rounded border border-[#30363d] bg-[#0d1117] p-2.5">
                <span className="block text-[10px] text-[#8b949e]">Average Time</span>
                <strong className="text-[#e3b341]">{metadata.timeComplexity.average}</strong>
              </div>
              <div className="rounded border border-[#30363d] bg-[#0d1117] p-2.5">
                <span className="block text-[10px] text-[#8b949e]">Worst Time</span>
                <strong className="text-[#ff7b72]">{metadata.timeComplexity.worst}</strong>
              </div>
              <div className="rounded border border-[#30363d] bg-[#0d1117] p-2.5">
                <span className="block text-[10px] text-[#8b949e]">Space</span>
                <strong className="text-[#79c0ff]">{metadata.spaceComplexity}</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px]">
              {metadata.stable !== null && (
                <span className="rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1">
                  Stable: <strong>{metadata.stable ? "Yes" : "No"}</strong>
                </span>
              )}
              {metadata.inPlace !== null && (
                <span className="rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1">
                  In-Place: <strong>{metadata.inPlace ? "Yes" : "No"}</strong>
                </span>
              )}
              <span className="rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1">
                Requires Sorted Input:{" "}
                <strong>{metadata.requiresSortedInput ? "Yes" : "No"}</strong>
              </span>
            </div>

            <div>
              <h3 className="mb-1 font-semibold text-[#7ee787]">Advantages</h3>
              <ul className="list-inside list-disc space-y-1 text-[#c9d1d9]">
                {metadata.advantages.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-1 font-semibold text-[#ff7b72]">Disadvantages</h3>
              <ul className="list-inside list-disc space-y-1 text-[#c9d1d9]">
                {metadata.disadvantages.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-1 font-semibold text-[#f0f6fc]">When to Use</h3>
              <p className="text-[#c9d1d9]">{metadata.whenToUse}</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
