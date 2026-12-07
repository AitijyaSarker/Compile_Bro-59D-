import { useEffect, useState } from "react";
import { BarChart3, Code2, Trophy } from "lucide-react";
import { CompilerStudio } from "./components/CompilerStudio";
import { GameMode } from "./components/game/GameMode";
import { AlgorithmVisualizer } from "./components/visualizer/AlgorithmVisualizer";

export type AppWorkspace = "compiler" | "visualizer" | "game";

function getInitialWorkspace(): AppWorkspace {
  if (typeof window !== "undefined") {
    if (window.location.hash === "#visualizer") return "visualizer";
    if (window.location.hash === "#game") return "game";
  }
  return "compiler";
}

export function App() {
  const [workspace, setWorkspace] = useState<AppWorkspace>(getInitialWorkspace);

  useEffect(() => {
    const onHashChange = () => {
      setWorkspace(getInitialWorkspace());
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function switchWorkspace(next: AppWorkspace) {
    setWorkspace(next);
    if (typeof window !== "undefined") {
      window.location.hash = `#${next}`;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0d1117] text-[#e6edf3]">
      {/* Platform-Level Navigation */}
      <nav
        aria-label="Primary Workspace Navigation"
        className="border-b border-[#30363d] bg-[#0d1117] px-4 py-2 sm:px-6"
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#8b949e]">
            <span className="font-semibold text-[#f0f6fc]">CompileBRO</span>
            <span aria-hidden="true">/</span>
            <span>Platform</span>
          </div>

          <div
            role="tablist"
            aria-label="Workspaces"
            className="flex rounded-md border border-[#30363d] bg-[#161b22] p-0.5 text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={workspace === "compiler"}
              onClick={() => switchWorkspace("compiler")}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition-colors ${
                workspace === "compiler"
                  ? "bg-[#1f6feb] text-white"
                  : "text-[#8b949e] hover:text-[#e6edf3]"
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Compiler Studio
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspace === "visualizer"}
              onClick={() => switchWorkspace("visualizer")}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition-colors ${
                workspace === "visualizer"
                  ? "bg-[#1f6feb] text-white"
                  : "text-[#8b949e] hover:text-[#e6edf3]"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Algorithm Visualizer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspace === "game"}
              onClick={() => switchWorkspace("game")}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition-colors ${
                workspace === "game"
                  ? "bg-[#1f6feb] text-white"
                  : "text-[#8b949e] hover:text-[#e6edf3]"
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              Game Mode
            </button>
          </div>
        </div>
      </nav>

      {/* Keep workspaces mounted so switching never resets state */}
      <div className={workspace === "compiler" ? "flex flex-1 flex-col" : "hidden"}>
        <CompilerStudio />
      </div>
      <div className={workspace === "visualizer" ? "flex flex-1 flex-col" : "hidden"}>
        <AlgorithmVisualizer />
      </div>
      <div className={workspace === "game" ? "flex flex-1 flex-col" : "hidden"}>
        <GameMode />
      </div>
    </div>
  );
}

export default App;
