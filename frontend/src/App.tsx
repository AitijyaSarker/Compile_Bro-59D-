import { useEffect, useState } from "react";
import { BarChart3, Code2, Terminal, Trophy } from "lucide-react";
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

const WORKSPACES: ReadonlyArray<{
  id: AppWorkspace;
  label: string;
  icon: typeof Code2;
}> = [
  { id: "compiler", label: "Compiler Studio", icon: Code2 },
  { id: "visualizer", label: "Algorithm Visualizer", icon: BarChart3 },
  { id: "game", label: "Game Mode", icon: Trophy },
];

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
    <div className="flex min-h-screen flex-col bg-[#090b10] text-[#f3f4f6]">
      {/* Unified Platform Shell */}
      <nav
        aria-label="Primary Workspace Navigation"
        className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#090b10]/90 px-4 py-2.5 backdrop-blur-md sm:px-6"
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          {/* Brand Mark */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3b82f6]/35 bg-[#3b82f6]/10 text-[#60a5fa] shadow-inner shadow-[#3b82f6]/15">
              <Terminal className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-white">
                  CompileBRO
                </span>
                <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#9ca3af] sm:inline-block">
                  IDE &amp; Learn
                </span>
              </div>
              <p className="hidden text-[11px] text-[#6b7280] sm:block">
                Compile. Visualize. Learn. Compete.
              </p>
            </div>
          </div>

          {/* Workspace Switcher */}
          <div
            role="tablist"
            aria-label="Workspaces"
            className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-white/[0.08] bg-[#0f131b] p-1 text-xs"
          >
            {WORKSPACES.map((item) => {
              const Icon = item.icon;
              const active = workspace === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchWorkspace(item.id)}
                  className={`cb-focus-ring flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-all duration-150 ${
                    active
                      ? "bg-[#2563eb] text-white shadow-sm shadow-[#2563eb]/30"
                      : "text-[#9ca3af] hover:bg-white/[0.04] hover:text-[#f3f4f6]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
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
