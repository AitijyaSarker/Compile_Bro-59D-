import { ArrowDownUp, Search } from "lucide-react";
import { getAlgorithmsByCategory } from "../../algorithms";
import type { AlgorithmId, AlgorithmMetadata } from "../../algorithms";

interface AlgorithmSelectorProps {
  selectedId: AlgorithmId;
  onSelect: (id: AlgorithmId) => void;
}

function AlgorithmCard({
  algo,
  selected,
  onSelect,
}: {
  algo: AlgorithmMetadata;
  selected: boolean;
  onSelect: (id: AlgorithmId) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(algo.id)}
      aria-pressed={selected}
      className={`cb-focus-ring w-full rounded-lg border p-2.5 text-left transition-all duration-150 ${
        selected
          ? "border-[#3b82f6]/70 bg-[#2563eb]/15 text-white shadow-sm shadow-[#2563eb]/15"
          : "border-white/[0.08] bg-[#090b10]/70 text-[#e5e7eb] hover:border-white/20 hover:bg-[#161b26]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold">{algo.name}</span>
        <span
          className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
            selected
              ? "bg-[#3b82f6]/25 text-[#93c5fd]"
              : "bg-white/[0.06] text-[#67e8f9]"
          }`}
        >
          {algo.timeComplexity.average}
        </span>
      </div>
      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#9ca3af]">
        {algo.shortDescription}
      </p>
    </button>
  );
}

export function AlgorithmSelector({ selectedId, onSelect }: AlgorithmSelectorProps) {
  const sorting = getAlgorithmsByCategory("sorting");
  const searching = getAlgorithmsByCategory("searching");

  return (
    <aside
      aria-label="Algorithm Selection"
      className="cb-panel flex flex-col gap-4 rounded-xl p-4"
    >
      <div>
        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
          <ArrowDownUp className="h-3.5 w-3.5 text-[#3b82f6]" />
          <span>Sorting ({sorting.length})</span>
        </div>
        <div className="space-y-2">
          {sorting.map((algo) => (
            <AlgorithmCard
              key={algo.id}
              algo={algo}
              selected={algo.id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>

      <div className="border-t border-white/[0.08] pt-3.5">
        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
          <Search className="h-3.5 w-3.5 text-[#10b981]" />
          <span>Searching ({searching.length})</span>
        </div>
        <div className="space-y-2">
          {searching.map((algo) => (
            <AlgorithmCard
              key={algo.id}
              algo={algo}
              selected={algo.id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
