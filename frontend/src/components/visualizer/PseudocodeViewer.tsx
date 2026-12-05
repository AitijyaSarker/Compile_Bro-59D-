interface PseudocodeViewerProps {
  lines: readonly string[];
  activeLine: number | null;
}

export function PseudocodeViewer({ lines, activeLine }: PseudocodeViewerProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-[#30363d] bg-[#0d1117] p-2 font-mono text-xs">
      {lines.map((line, idx) => {
        const lineNum = idx + 1;
        const isActive = activeLine === lineNum;
        return (
          <div
            key={lineNum}
            data-testid={`pseudocode-line-${lineNum}`}
            data-active={isActive ? "true" : "false"}
            className={`flex gap-3 rounded px-2 py-1 transition-colors motion-reduce:transition-none ${
              isActive
                ? "bg-[#1f6feb]/25 text-[#f0f6fc] ring-1 ring-[#58a6ff]/50"
                : "text-[#8b949e]"
            }`}
          >
            <span className="w-5 shrink-0 select-none text-right text-[#6e7681]">{lineNum}</span>
            <pre className="whitespace-pre font-mono">{line}</pre>
          </div>
        );
      })}
    </div>
  );
}
