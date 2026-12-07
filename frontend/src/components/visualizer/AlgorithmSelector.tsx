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
      className={`w-full rounded-md border p-2.5 text-left transition-colors ${
        selected
          ? "border-[#58a6ff] bg-[#1f6feb]/15 text-[#f0f6fc]"
          : "border-[#30363d] bg-[#0d1117] text-[#c9d1d9] hover:border-[#8b949e] hover:bg-[#1f242c]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold">{algo.name}</span>
        <span className="rounded bg-[#21262d] px-1.5 py-0.5 font-mono text-[10px] text-[#79c0ff]">
          {algo.timeComplexity.average}
        </span>
      </div>
      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#8b949e]">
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
      className="flex flex-col gap-4 rounded-lg border border-[#30363d] bg-[#161b22] p-3.5"
    >
      <div>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
          <ArrowDownUp className="h-3.5 w-3.5 text-[#58a6ff]" />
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

      <div className="border-t border-[#30363d] pt-3">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
          <Search className="h-3.5 w-3.5 text-[#3fb950]" />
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
