import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Loader2,
  Play,
  RotateCcw,
  Terminal,
} from "lucide-react";
import { checkBackendHealth, compileCustomCode } from "../api/compilerApi";
import { CODE_PRESETS } from "../data/presets";
import { simulateAstExecution } from "../interpreter/astInterpreter";
import type { ExecutionTrace } from "../interpreter/types";
import type { CustomCompileResult } from "../types/compiler";
import { AstTreeView } from "./AstTreeView";
import { LiveExecutionPanel } from "./LiveExecutionPanel";
import { MultiLanguageStudio } from "./MultiLanguageStudio";

type StageTab =
  | "live"
  | "diagnostics"
  | "tokens"
  | "parser"
  | "ast"
  | "symbolTable"
  | "semantic"
  | "tac";

const LIVE_DEBOUNCE_MS = 350;

type StudioMode = "modeA" | "modeB";

export function CompilerStudio() {
  const [mode, setMode] = useState<StudioMode>("modeA");
  const [source, setSource] = useState<string>(CODE_PRESETS[0].code);
  const [selectedPreset, setSelectedPreset] = useState<string>(CODE_PRESETS[0].id);
  const [activeTab, setActiveTab] = useState<StageTab>("tac");
  const [isCompiling, setIsCompiling] = useState(false);
  const [result, setResult] = useState<CustomCompileResult | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [health, setHealth] = useState<{
    checked: boolean;
    ok: boolean;
    compilerAvailable: boolean;
  }>({ checked: false, ok: false, compilerAvailable: false });
  const [copiedTac, setCopiedTac] = useState(false);
  const [isLiveAnalyzing, setIsLiveAnalyzing] = useState(false);
  const [isTraceStale, setIsTraceStale] = useState(false);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<number | null>(null);

  const executionTrace = useMemo<ExecutionTrace | null>(() => {
    if (!result || !result.success || !result.stages.ast.tree) {
      return null;
    }
    return simulateAstExecution(result.stages.ast.tree, result.stages.symbolTable.entries);
  }, [result]);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const runAnalysis = useCallback(
    async (targetSource: string, options: { isManual: boolean }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++requestIdRef.current;

      if (options.isManual) {
        setIsCompiling(true);
      } else {
        setIsLiveAnalyzing(true);
      }
      setNetworkError(null);
      setCopiedTac(false);

      try {
        const data = await compileCustomCode(targetSource, controller.signal);
        if (reqId !== requestIdRef.current) return;
        setResult(data);
        setIsTraceStale(false);
        if (options.isManual) {
          setActiveTab(data.success ? "tac" : "diagnostics");
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;
        if (reqId !== requestIdRef.current) return;
        setResult(null);
        setIsTraceStale(false);
        setNetworkError(err instanceof Error ? err.message : "Failed to reach compiler backend.");
      } finally {
        if (reqId === requestIdRef.current) {
          setIsCompiling(false);
          setIsLiveAnalyzing(false);
        }
      }
    },
    []
  );

  function scheduleLiveAnalysis(nextSource: string) {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    abortRef.current?.abort();
    setIsTraceStale(true);

    if (nextSource.trim() === "") {
      requestIdRef.current++;
      setIsLiveAnalyzing(false);
      setResult(null);
      setNetworkError(null);
      setIsTraceStale(false);
      return;
    }

    debounceRef.current = window.setTimeout(() => {
      void runAnalysis(nextSource, { isManual: false });
    }, LIVE_DEBOUNCE_MS);
  }

  function handleSourceChange(nextSource: string) {
    setSource(nextSource);
    scheduleLiveAnalysis(nextSource);
  }

  useEffect(() => {
    let active = true;
    checkBackendHealth()
      .then((h) => {
        if (active) setHealth({ checked: true, ok: h.ok, compilerAvailable: h.compilerAvailable });
      })
      .catch(() => {
        if (active) setHealth({ checked: true, ok: false, compilerAvailable: false });
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCompile() {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    await runAnalysis(source, { isManual: true });
  }

  function handlePresetChange(presetId: string) {
    setSelectedPreset(presetId);
    const preset = CODE_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setSource(preset.code);
      setActiveTab("live");
      scheduleLiveAnalysis(preset.code);
    }
  }

  function handleClear() {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    abortRef.current?.abort();
    requestIdRef.current++;
    setSource("");
    setResult(null);
    setNetworkError(null);
    setIsTraceStale(false);
    setIsLiveAnalyzing(false);
  }

  async function handleCopyTac() {
    if (!result?.stages.tac.instructions.length) return;
    await navigator.clipboard?.writeText(result.stages.tac.instructions.join("\n"));
    setCopiedTac(true);
    setTimeout(() => setCopiedTac(false), 1500);
  }

  const tabs: Array<{ id: StageTab; label: string; badge?: string | number }> = [
    {
      id: "live",
      label: "Live Preview",
      badge: isLiveAnalyzing ? "..." : undefined,
    },
    {
      id: "diagnostics",
      label: "Diagnostics",
      badge: result ? result.diagnostics.length : undefined,
    },
    {
      id: "tokens",
      label: "Tokens",
      badge: result ? result.stages.lexer.tokens.length : undefined,
    },
    { id: "parser", label: "Parser" },
    { id: "ast", label: "AST" },
    {
      id: "symbolTable",
      label: "Symbol Table",
      badge: result ? result.stages.symbolTable.entries.length : undefined,
    },
    { id: "semantic", label: "Semantic" },
    {
      id: "tac",
      label: "TAC",
      badge: result?.stages.tac.available ? result.stages.tac.instructions.length : undefined,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#0d1117] text-[#e6edf3]">
      {/* Top Navigation / Mode Header */}
      <header className="border-b border-[#30363d] bg-[#161b22] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#30363d] bg-[#0d1117] text-[#58a6ff]">
              <Terminal className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold tracking-tight text-[#f0f6fc]">
                  CompileBRO
                </span>
                <span className="rounded border border-[#30363d] bg-[#0d1117] px-1.5 py-0.5 text-[11px] font-medium text-[#8b949e]">
                  Compiler Studio
                </span>
              </div>
              <p className="text-xs text-[#8b949e]">Compile. Visualize. Learn. Compete.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher */}
            <div
              className="flex rounded-md border border-[#30363d] bg-[#0d1117] p-0.5 text-xs"
              role="tablist"
              aria-label="Compiler Studio Modes"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "modeA"}
                onClick={() => setMode("modeA")}
                className={`flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition-colors ${
                  mode === "modeA"
                    ? "bg-[#1f6feb] text-white"
                    : "text-[#8b949e] hover:text-[#e6edf3]"
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                Mode A: Custom Compiler
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "modeB"}
                onClick={() => setMode("modeB")}
                className={`flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition-colors ${
                  mode === "modeB"
                    ? "bg-[#1f6feb] text-white"
                    : "text-[#8b949e] hover:text-[#e6edf3]"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Mode B: Multi-Language
              </button>
            </div>

            {/* Backend Status Pill */}
            <div
              className="flex items-center gap-1.5 rounded-full border border-[#30363d] bg-[#0d1117] px-2.5 py-1 text-xs"
              aria-label="Backend status"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  !health.checked
                    ? "bg-[#8b949e]"
                    : health.ok && health.compilerAvailable
                      ? "bg-[#3fb950]"
                      : "bg-[#f85149]"
                }`}
              />
              <span className="text-[#8b949e]">
                {!health.checked
                  ? "Checking API..."
                  : health.ok && health.compilerAvailable
                    ? "Compiler Ready"
                    : "API Offline"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {mode === "modeB" ? (
        <MultiLanguageStudio />
      ) : (
        /* Main Split Workspace (Mode A) */
      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left Pane: Source Editor */}
        <section className="flex flex-col rounded-lg border border-[#30363d] bg-[#161b22] lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363d] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <label htmlFor="preset-select" className="text-xs font-medium text-[#8b949e]">
                Example:
              </label>
              <select
                id="preset-select"
                value={selectedPreset}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1 text-xs text-[#e6edf3] focus:border-[#58a6ff] focus:outline-none"
              >
                {CODE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                disabled={isCompiling}
                className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 text-xs font-medium text-[#8b949e] hover:border-[#8b949e] hover:text-[#e6edf3] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
              <button
                type="button"
                onClick={handleCompile}
                disabled={isCompiling}
                className="inline-flex items-center gap-1.5 rounded bg-[#238636] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2ea043] focus:outline-none focus:ring-2 focus:ring-[#3fb950] disabled:cursor-wait disabled:opacity-70"
              >
                {isCompiling ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Compiling...
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Compile
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="relative min-h-[380px] flex-1 overflow-hidden rounded-b-lg bg-[#0d1117]">
            <Editor
              height="480px"
              defaultLanguage="c"
              theme="vs-dark"
              value={source}
              onChange={(val) => handleSourceChange(val ?? "")}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                lineNumbers: "on",
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
              }}
              loading={
                <textarea
                  aria-label="Mini-language source code editor"
                  value={source}
                  onChange={(e) => handleSourceChange(e.target.value)}
                  className="h-[480px] w-full resize-none bg-[#0d1117] p-4 font-mono text-sm text-[#e6edf3] focus:outline-none"
                  spellCheck={false}
                />
              }
            />
          </div>
        </section>

        {/* Right Pane: Pipeline Output */}
        <section className="flex flex-col rounded-lg border border-[#30363d] bg-[#161b22] lg:col-span-6">
          {/* Status Banner */}
          <div className="border-b border-[#30363d] px-4 py-2.5">
            {networkError ? (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-md border border-[#f85149]/40 bg-[#f85149]/10 px-3 py-2 text-xs text-[#ff7b72]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>API Error: {networkError}</span>
              </div>
            ) : result ? (
              <div
                role="status"
                className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs ${
                  result.success
                    ? "border-[#3fb950]/40 bg-[#3fb950]/10 text-[#7ee787]"
                    : "border-[#f85149]/40 bg-[#f85149]/10 text-[#ff7b72]"
                }`}
              >
                <div className="flex items-center gap-2 font-medium">
                  {result.success ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Compilation succeeded — all 6 stages passed.</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>
                        Compilation failed at{" "}
                        <strong className="uppercase">{result.failedStage}</strong> stage (
                        {result.diagnostics.length} diagnostic
                        {result.diagnostics.length === 1 ? "" : "s"}).
                      </span>
                    </>
                  )}
                </div>
                <span className="font-mono text-[11px] opacity-80">
                  {result.executionTimeMs} ms
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between text-xs text-[#8b949e]">
                <span>Compiler Pipeline Inspector</span>
                <span>Click Compile to run Flex + Bison + TAC</span>
              </div>
            )}
          </div>

          {/* Stage Tabs */}
          <div
            className="flex gap-1 overflow-x-auto border-b border-[#30363d] px-3 pt-2"
            role="tablist"
            aria-label="Compiler Output Stages"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 pb-2 text-xs font-medium transition-colors ${
                    active
                      ? "border-[#58a6ff] text-[#f0f6fc]"
                      : "border-transparent text-[#8b949e] hover:text-[#e6edf3]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="rounded-full bg-[#21262d] px-1.5 py-0.2 font-mono text-[10px] text-[#c9d1d9]">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Panel Content */}
          <div className="flex-1 overflow-auto p-4 text-xs">
            {!result && !isCompiling && !isLiveAnalyzing && activeTab !== "live" && (
              <div className="flex h-64 flex-col items-center justify-center text-center text-[#8b949e]">
                <Terminal className="mb-2 h-8 w-8 opacity-40" />
                <p className="text-sm font-medium text-[#c9d1d9]">No compilation output yet</p>
                <p className="mt-1 max-w-xs text-xs">
                  Edit code for live updates or click <strong>Compile</strong> to inspect tokens,
                  AST, symbol table, semantic checks, and TAC.
                </p>
              </div>
            )}

            {activeTab === "live" && !isCompiling && (
              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-[#c9d1d9]">
                    <span className="inline-flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-[#58a6ff]" />
                      Live Program Structure (AST)
                    </span>
                    {isLiveAnalyzing && (
                      <span className="font-mono text-[10px] text-[#79c0ff]">Syncing...</span>
                    )}
                  </div>
                  {result?.stages.ast.available && result.stages.ast.tree ? (
                    <AstTreeView tree={result.stages.ast.tree} />
                  ) : (
                    <div className="rounded border border-[#30363d] bg-[#0d1117] p-3 text-xs text-[#8b949e]">
                      {source.trim() === ""
                        ? "Program structure will appear here as you type."
                        : result && !result.success
                          ? "Program structure unavailable until syntax/lexical errors are resolved."
                          : "Edit code or click Compile to inspect live program structure."}
                    </div>
                  )}
                </div>

                <LiveExecutionPanel
                  trace={executionTrace}
                  isAnalyzing={isLiveAnalyzing}
                  isStale={isTraceStale}
                  hasErrors={Boolean(result && !result.success)}
                  isEmptySource={source.trim() === ""}
                />
              </div>
            )}

            {isCompiling && (
              <div className="flex h-64 flex-col items-center justify-center text-[#8b949e]">
                <Loader2 className="mb-2 h-6 w-6 animate-spin text-[#58a6ff]" />
                <p>Running Flex, Bison, Semantic Analyzer, and TAC Generator...</p>
              </div>
            )}

            {result && !isCompiling && activeTab === "diagnostics" && (
              <div className="space-y-2">
                {result.diagnostics.length === 0 ? (
                  <div className="rounded border border-[#3fb950]/30 bg-[#3fb950]/10 p-3 text-[#7ee787]">
                    No lexical, syntax, or semantic errors detected.
                  </div>
                ) : (
                  result.diagnostics.map((d, idx) => (
                    <div
                      key={`${d.stage}-${d.line}-${idx}`}
                      className="rounded border border-[#f85149]/30 bg-[#0d1117] p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#f85149]/20 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#ff7b72]">
                          {d.stage}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#f0f6fc]">
                          Line {d.line}
                        </span>
                        <span className="font-mono text-[11px] text-[#8b949e]">{d.kind}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#e6edf3]">{d.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {result && !isCompiling && activeTab === "tokens" && (
              <div className="overflow-x-auto rounded border border-[#30363d]">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b border-[#30363d] bg-[#0d1117] text-[#8b949e]">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Line</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Lexeme</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {result.stages.lexer.tokens.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-4 text-center text-[#8b949e]">
                          No tokens produced.
                        </td>
                      </tr>
                    ) : (
                      result.stages.lexer.tokens.map((tok, i) => (
                        <tr key={`${tok.line}-${tok.lexeme}-${i}`} className="hover:bg-[#1f242c]">
                          <td className="px-3 py-1.5 text-[#6e7681]">{i + 1}</td>
                          <td className="px-3 py-1.5 text-[#8b949e]">{tok.line}</td>
                          <td className="px-3 py-1.5 text-[#79c0ff]">{tok.type}</td>
                          <td className="px-3 py-1.5 text-[#f0f6fc]">{tok.lexeme}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {result && !isCompiling && activeTab === "parser" && (
              <div className="space-y-3">
                <div
                  className={`rounded border p-3 ${
                    result.stages.parser.valid
                      ? "border-[#3fb950]/30 bg-[#3fb950]/10 text-[#7ee787]"
                      : "border-[#f85149]/30 bg-[#f85149]/10 text-[#ff7b72]"
                  }`}
                >
                  {result.stages.parser.valid
                    ? "Syntax Analysis Passed (0 syntax errors)."
                    : `Syntax Analysis Failed (${result.stages.parser.errors.length} error(s)).`}
                </div>
                {result.stages.parser.errors.map((err, i) => (
                  <div
                    key={`${err.line}-${i}`}
                    className="rounded border border-[#30363d] bg-[#0d1117] p-3 font-mono"
                  >
                    <span className="text-[#ff7b72]">Line {err.line}:</span>{" "}
                    <span className="text-[#e6edf3]">{err.message}</span>
                  </div>
                ))}
              </div>
            )}

            {result && !isCompiling && activeTab === "ast" && (
              <div>
                {result.stages.ast.available && result.stages.ast.tree ? (
                  <AstTreeView tree={result.stages.ast.tree} />
                ) : (
                  <div className="rounded border border-[#30363d] bg-[#0d1117] p-4 text-[#8b949e]">
                    AST is unavailable because lexical or syntax analysis failed.
                  </div>
                )}
              </div>
            )}

            {result && !isCompiling && activeTab === "symbolTable" && (
              <div className="overflow-x-auto rounded border border-[#30363d]">
                {!result.stages.symbolTable.available ? (
                  <div className="bg-[#0d1117] p-4 text-[#8b949e]">
                    Symbol table is unavailable because parsing did not complete.
                  </div>
                ) : (
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-[#30363d] bg-[#0d1117] text-[#8b949e]">
                      <tr>
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Scope ID</th>
                        <th className="px-3 py-2">Scope Name</th>
                        <th className="px-3 py-2">Line</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#21262d]">
                      {result.stages.symbolTable.entries.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-3 py-4 text-center text-[#8b949e]">
                            No symbols declared.
                          </td>
                        </tr>
                      ) : (
                        result.stages.symbolTable.entries.map((entry, idx) => (
                          <tr
                            key={`${entry.name}-${entry.scope}-${idx}`}
                            className="hover:bg-[#1f242c]"
                          >
                            <td className="px-3 py-1.5 font-semibold text-[#f0f6fc]">
                              {entry.name}
                            </td>
                            <td className="px-3 py-1.5 text-[#7ee787]">{entry.type}</td>
                            <td className="px-3 py-1.5 text-[#8b949e]">{entry.scope}</td>
                            <td className="px-3 py-1.5 text-[#79c0ff]">{entry.scopeName}</td>
                            <td className="px-3 py-1.5 text-[#8b949e]">{entry.lineDeclared}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {result && !isCompiling && activeTab === "semantic" && (
              <div className="space-y-3">
                {result.failedStage === "lexical" || result.failedStage === "syntax" ? (
                  <div className="rounded border border-[#30363d] bg-[#0d1117] p-4 text-[#8b949e]">
                    Semantic analysis did not run because the {result.failedStage} stage failed.
                  </div>
                ) : result.stages.semantic.passed ? (
                  <div className="rounded border border-[#3fb950]/30 bg-[#3fb950]/10 p-3 text-[#7ee787]">
                    Semantic Analysis Passed (0 semantic errors).
                  </div>
                ) : (
                  result.stages.semantic.diagnostics.map((d, i) => (
                    <div
                      key={`${d.kind}-${d.line}-${i}`}
                      className="rounded border border-[#f85149]/30 bg-[#0d1117] p-3"
                    >
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-[#ff7b72]">Line {d.line}</span>
                        <span className="rounded bg-[#21262d] px-1.5 py-0.5 text-[10px] text-[#ffa657]">
                          {d.kind}
                        </span>
                      </div>
                      <p className="mt-1 text-[#e6edf3]">{d.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {result && !isCompiling && activeTab === "tac" && (
              <div>
                {!result.stages.tac.available ? (
                  <div className="rounded border border-[#30363d] bg-[#0d1117] p-4 text-[#8b949e]">
                    Three Address Code (TAC) is not generated when compilation fails at an earlier
                    stage.
                  </div>
                ) : result.stages.tac.instructions.length === 0 ? (
                  <div className="rounded border border-[#30363d] bg-[#0d1117] p-4 text-[#8b949e]">
                    Program compiled cleanly with 0 TAC instructions.
                  </div>
                ) : (
                  <div className="rounded border border-[#30363d] bg-[#0d1117]">
                    <div className="flex items-center justify-between border-b border-[#30363d] px-3 py-2">
                      <span className="font-mono text-[11px] text-[#8b949e]">
                        Three Address Code ({result.stages.tac.instructions.length} instructions)
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyTac}
                        className="inline-flex items-center gap-1 rounded border border-[#30363d] px-2 py-1 text-[11px] text-[#c9d1d9] hover:bg-[#1f242c]"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedTac ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <pre className="overflow-x-auto p-3 font-mono text-xs leading-6 text-[#e6edf3]">
                      {result.stages.tac.instructions.map((line, i) => (
                        <div key={`${line}-${i}`} className="flex gap-4">
                          <span className="w-6 select-none text-right text-[#6e7681]">
                            {i + 1}
                          </span>
                          <span className={line.endsWith(":") ? "text-[#d2a8ff]" : "text-[#e6edf3]"}>
                            {line}
                          </span>
                        </div>
                      ))}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>
      )}
    </div>
  );
}
