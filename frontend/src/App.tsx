import { useEffect, useState } from "react";
import { BarChart3, Code2, Moon, Sun, Trophy } from "lucide-react";
import { CompilerStudio } from "./components/CompilerStudio";
import { GameMode } from "./components/game/GameMode";
import { LaunchIntro } from "./components/LaunchIntro";
import { AlgorithmVisualizer } from "./components/visualizer/AlgorithmVisualizer";
import { useTheme } from "./theme/useTheme";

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
  const { theme, toggleTheme } = useTheme();
  const editorTheme = theme === "dark" ? "vs-dark" : "light";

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
      <LaunchIntro />
      {/* Unified Platform Shell */}
      <nav
        aria-label="Primary Workspace Navigation"
        className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#090b10]/90 px-4 py-2.5 backdrop-blur-md sm:px-6"
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          {/* Brand Mark */}
          <a
            href="#compiler"
            onClick={() => switchWorkspace("compiler")}
            className={`cb-focus-ring flex items-center gap-3 rounded-lg transition-colors ${
              theme === "light" ? "bg-[#0f172a] px-2.5 py-1" : ""
            }`}
          >
            <img
              src="/gemini-svg.svg"
              alt="CompileBRO"
              className="h-9 w-auto select-none"
            />
            <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#9ca3af] md:inline-block">
              IDE &amp; Learn
            </span>
          </a>

          {/* Workspace Switcher & Theme Toggle */}
          <div className="flex flex-wrap items-center gap-2">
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

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "light"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="cb-focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0f131b] px-2.5 text-xs font-medium text-[#9ca3af] transition-colors hover:border-white/20 hover:text-[#f3f4f6]"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#fbbf24]" />
                  <span className="hidden md:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#3b82f6]" />
                  <span className="hidden md:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Keep workspaces mounted so switching never resets state */}
      <div className={workspace === "compiler" ? "flex flex-1 flex-col" : "hidden"}>
        <CompilerStudio editorTheme={editorTheme} />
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
