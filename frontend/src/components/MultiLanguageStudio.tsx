import { useCallback, useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Terminal,
  Trash2,
} from "lucide-react";
import { analyzeMultiLangCode } from "../analysis/multiLangAnalyzer";
import { executeMultiLangCode, fetchLanguageCatalog } from "../api/compilerApi";
import type {
  LanguageCatalogResponse,
  LanguageDescriptor,
  MultiLangExecuteResult,
} from "../types/compiler";
import { AstTreeView } from "./AstTreeView";

const FALLBACK_STARTER = `// Select a language once the backend language registry loads.\n`;

interface MultiLanguageStudioProps {
  editorTheme?: "vs-dark" | "light";
}

type ModeBTab =
  | "output"
  | "diagnostics"
  | "tokens"
  | "parser"
  | "ast"
  | "symbolTable"
  | "semantic"
  | "tac"
  | "compiler"
  | "stdin";

export function MultiLanguageStudio({ editorTheme = "vs-dark" }: MultiLanguageStudioProps) {
  const [catalog, setCatalog] = useState<LanguageCatalogResponse | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [selectedLangId, setSelectedLangId] = useState<string>("python");
  const [codeByLang, setCodeByLang] = useState<Record<string, string>>({});
  const [stdin, setStdin] = useState<string>("");
  const [activeTab, setActiveTab] = useState<ModeBTab>("output");

  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<MultiLangExecuteResult | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [copiedTac, setCopiedTac] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const data = await fetchLanguageCatalog();
      setCatalog(data);
      const firstSupported = data.languages.find((l) => l.supported);
      setCodeByLang((prev) => {
        const next = { ...prev };
        for (const lang of data.languages) {
          if (lang.supported && next[lang.id] === undefined && lang.starterCode) {
            next[lang.id] = lang.starterCode;
          }
        }
        return next;
      });
      setSelectedLangId((curr) => {
        if (data.languages.some((l) => l.id === curr && l.supported)) return curr;
        return firstSupported ? firstSupported.id : curr;
      });
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : "Failed to load language registry from backend."
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const supportedLanguages: LanguageDescriptor[] =
    catalog?.languages.filter((l) => l.supported) ?? [];
  const comingSoonLanguages: LanguageDescriptor[] =
    catalog?.languages.filter((l) => !l.supported) ?? [];

  const activeLanguage = supportedLanguages.find((l) => l.id === selectedLangId);
  const currentCode = codeByLang[selectedLangId] ?? activeLanguage?.starterCode ?? FALLBACK_STARTER;

  const analysis = useMemo(
    () => analyzeMultiLangCode(selectedLangId, currentCode),
    [selectedLangId, currentCode]
  );

  async function handleCopyTac() {
    if (!analysis.tac.length) return;
    await navigator.clipboard?.writeText(analysis.tac.join("\n"));
    setCopiedTac(true);
    setTimeout(() => setCopiedTac(false), 1500);
  }

  const executionEnabled = Boolean(catalog?.executionEnabled && activeLanguage?.executionAvailable);

  function handleLanguageChange(langId: string) {
    setSelectedLangId(langId);
    setResult(null);
    setExecError(null);
  }

  function handleCodeChange(val: string) {
    setCodeByLang((prev) => ({ ...prev, [selectedLangId]: val }));
  }

  function handleResetStarter() {
    if (!activeLanguage?.starterCode) return;
    setCodeByLang((prev) => ({ ...prev, [selectedLangId]: activeLanguage.starterCode! }));
    setResult(null);
    setExecError(null);
  }

  function handleClearOutput() {
    setResult(null);
    setExecError(null);
  }

  async function handleRun() {
    if (!activeLanguage) return;
    setIsRunning(true);
    setExecError(null);
    try {
      const res = await executeMultiLangCode({
        language: activeLanguage.id,
        code: currentCode,
        stdin,
      });
      setResult(res);
      setActiveTab(!res.compileSuccess && res.compileError ? "compiler" : "output");
    } catch (err) {
      setResult(null);
      setExecError(
        err instanceof Error ? err.message : "Execution request failed."
      );
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 p-4 sm:p-6">
      {/* Sandbox Availability Disclosure Banner */}
      {!loadingCatalog && catalog && !catalog.executionEnabled && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f59e0b]/35 bg-[#f59e0b]/10 px-4 py-3 text-xs text-[#fcd34d]"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold text-white">
                Execution Disabled — Configure Cloud or Docker Sandbox
              </p>
              <p className="mt-0.5 text-xs text-[#fde68a]/85">
                {catalog.sandboxReason} Configure <code>JUDGE0_API_KEY</code> and{" "}
                <code>JUDGE0_API_URL</code> in <code>server/.env</code>, or start a verified Docker
                sandbox.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="cb-focus-ring inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#090b10] px-3 py-1.5 text-xs font-medium text-[#f3f4f6] transition-colors hover:border-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Status
          </button>
        </div>
      )}

      {catalogError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/10 px-4 py-3 text-xs text-[#fca5a5]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Registry Error: {catalogError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="cb-focus-ring rounded-md border border-white/10 bg-[#090b10] px-3 py-1 text-xs text-[#f3f4f6]"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Pane: Language Selector & Editor */}
        <section className="cb-panel flex flex-col overflow-hidden rounded-xl lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#161b26]/70 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <label htmlFor="language-select" className="text-xs font-medium text-[#9ca3af]">
                Language:
              </label>
              <select
                id="language-select"
                value={selectedLangId}
                onChange={(e) => handleLanguageChange(e.target.value)}
                disabled={loadingCatalog || supportedLanguages.length === 0}
                className="cb-focus-ring rounded-md border border-white/10 bg-[#090b10] px-2.5 py-1 text-xs text-[#f3f4f6]"
              >
                <optgroup label="Supported Languages">
                  {supportedLanguages.map((lang) => (
                    <option key={lang.id} value={lang.id}>
                      {lang.name}
                      {lang.versionHint ? ` (${lang.versionHint})` : ""}
                      {lang.executionAvailable ? "" : " — Sandbox Required"}
                    </option>
                  ))}
                </optgroup>
                {comingSoonLanguages.length > 0 && (
                  <optgroup label="Coming Soon (Unavailable)">
                    {comingSoonLanguages.map((lang) => (
                      <option key={lang.id} value={lang.id} disabled>
                        {lang.name} (Coming Soon)
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {activeLanguage && (
                <span className="rounded bg-[#21262d] px-2 py-0.5 text-[11px] text-[#8b949e]">
                  {activeLanguage.requiresCompilation ? "Compiled" : "Interpreted"}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetStarter}
                disabled={!activeLanguage?.starterCode || isRunning}
                className="inline-flex items-center gap-1 rounded border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 text-xs font-medium text-[#8b949e] hover:border-[#8b949e] hover:text-[#e6edf3] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={handleRun}
                disabled={isRunning || !executionEnabled}
                title={
                  executionEnabled
                    ? `Execute ${activeLanguage?.name ?? ""} in sandbox`
                    : "Execution disabled until a cloud or Docker sandbox is active"
                }
                className="inline-flex items-center gap-1.5 rounded bg-[#238636] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2ea043] focus:outline-none focus:ring-2 focus:ring-[#3fb950] disabled:cursor-not-allowed disabled:bg-[#21262d] disabled:text-[#8b949e]"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    {activeLanguage?.actionLabel ?? "Run"}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="relative min-h-[380px] flex-1 overflow-hidden bg-[#090b10]">
            <Editor
              height="480px"
              language={activeLanguage?.monacoLanguage ?? "plaintext"}
              theme={editorTheme}
              value={currentCode}
              onChange={(val) => handleCodeChange(val ?? "")}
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
                  aria-label="Multi-language code editor"
                  value={currentCode}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  className="h-[480px] w-full resize-none bg-[#090b10] p-4 font-mono text-sm text-[#f3f4f6] focus:outline-none"
                  spellCheck={false}
                />
              }
            />
          </div>
          <div className="flex items-center justify-between border-t border-white/[0.06] bg-[#0f131b] px-4 py-1.5 text-[11px] text-[#6b7280]">
            <span>{activeLanguage?.name ?? "Multi-Language"}</span>
            <span className="font-mono">
              {currentCode.split("\n").length} lines · {currentCode.length} chars
            </span>
          </div>
        </section>

        {/* Right Pane: Execution Inspector */}
        <section className="cb-panel flex flex-col overflow-hidden rounded-xl lg:col-span-6">
          {/* Status Banner */}
          <div className="border-b border-white/[0.08] bg-[#161b26]/50 px-4 py-2.5">
            {execError ? (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-[#ef4444]/35 bg-[#ef4444]/10 px-3 py-2 text-xs text-[#fca5a5]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Execution Blocked / Error: {execError}</span>
              </div>
            ) : result ? (
              <div
                role="status"
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                  result.compileSuccess && result.exitCode === 0 && !result.timedOut
                    ? "border-[#10b981]/35 bg-[#10b981]/10 text-[#6ee7b7]"
                    : "border-[#ef4444]/35 bg-[#ef4444]/10 text-[#fca5a5]"
                }`}
              >
                <div className="flex items-center gap-2 font-medium">
                  {result.compileSuccess && result.exitCode === 0 && !result.timedOut ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {result.timedOut
                      ? "Execution timed out"
                      : !result.compileSuccess
                        ? "Compilation failed"
                        : `Exit Code: ${result.exitCode ?? "N/A"}`}
                  </span>
                </div>
                <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[11px] opacity-90">
                  {result.executionTimeMs} ms | Sandbox: {result.sandboxMode}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between text-xs text-[#9ca3af]">
                <span>Execution Inspector</span>
                <span className="text-[#6b7280]">
                  {executionEnabled
                    ? `Click ${activeLanguage?.actionLabel ?? "Run"} to execute ${activeLanguage?.name ?? "code"}`
                    : "Execution disabled until sandbox is active"}
                </span>
              </div>
            )}
          </div>

          {/* Stage Tabs */}
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0f131b] px-3 pt-2">
            <div
              className="flex gap-1 overflow-x-auto"
              role="tablist"
              aria-label="Execution Output Stages"
            >
              {(
                [
                  { id: "output", label: "Output" },
                  {
                    id: "diagnostics",
                    label: "Diagnostics",
                    badge: analysis.diagnostics.length,
                  },
                  {
                    id: "tokens",
                    label: "Tokens",
                    badge: analysis.tokens.length,
                  },
                  { id: "parser", label: "Parser" },
                  { id: "ast", label: "AST" },
                  {
                    id: "symbolTable",
                    label: "Symbol Table",
                    badge: analysis.symbols.length,
                  },
                  { id: "semantic", label: "Semantic" },
                  {
                    id: "tac",
                    label: "TAC",
                    badge: analysis.tac.length,
                  },
                  {
                    id: "compiler",
                    label: "Compiler",
                    badge: result && !result.compileSuccess ? 1 : undefined,
                  },
                  {
                    id: "stdin",
                    label: "Input (stdin)",
                    badge: stdin.trim() ? "•" : undefined,
                  },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`cb-focus-ring flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 pb-2 text-xs font-medium transition-colors ${
                      active
                        ? "border-[#3b82f6] text-white"
                        : "border-transparent text-[#9ca3af] hover:text-[#f3f4f6]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {"badge" in tab && tab.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                          active
                            ? "bg-[#3b82f6]/20 text-[#93c5fd]"
                            : "bg-white/[0.06] text-[#9ca3af]"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleClearOutput}
              disabled={!result && !execError}
              className="cb-focus-ring mb-1.5 inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#090b10] px-2 py-1 text-[11px] text-[#9ca3af] transition-colors hover:text-[#f3f4f6] disabled:opacity-40"
            >
              <Trash2 className="h-3 w-3" />
              Clear Output
            </button>
          </div>

          {/* Tab Panel Content */}
          <div className="flex-1 overflow-auto p-4 text-xs">
            {/* Keep stdin mounted so tests & user edits persist across tab switches */}
            <div className={activeTab === "stdin" ? "space-y-2" : "hidden"}>
              <div className="flex items-center justify-between">
                <label htmlFor="stdin-input" className="text-xs font-medium text-[#e5e7eb]">
                  Standard Input (stdin)
                </label>
                <span className="font-mono text-[11px] text-[#6b7280]">Optional</span>
              </div>
              <textarea
                id="stdin-input"
                aria-label="Standard input"
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Enter program stdin lines here..."
                rows={8}
                className="w-full resize-y rounded-lg border border-white/10 bg-[#090b10] p-3 font-mono text-xs text-[#f3f4f6] placeholder-[#6b7280] focus:border-[#3b82f6] focus:outline-none"
              />
            </div>

            {activeTab !== "stdin" && isRunning && (
              <div className="flex h-56 flex-col items-center justify-center text-[#9ca3af]">
                <Loader2 className="mb-2 h-6 w-6 animate-spin text-[#3b82f6]" />
                <p>Executing inside isolated sandbox...</p>
              </div>
            )}

            {activeTab === "output" && !isRunning && !result && !execError && (
              <div className="flex h-56 flex-col items-center justify-center text-center text-[#9ca3af]">
                <Terminal className="mb-2 h-8 w-8 opacity-40" />
                <p className="font-medium text-[#e5e7eb]">
                  {executionEnabled
                    ? "Ready to run"
                    : "Execution unavailable (no active sandbox)"}
                </p>
                <p className="mt-1 max-w-xs text-xs">
                  {executionEnabled
                    ? `Click ${activeLanguage?.actionLabel ?? "Run"} to execute ${activeLanguage?.name ?? "code"}.`
                    : "Supported languages are configured, and execution remains disabled until sandboxing is verified."}
                </p>
              </div>
            )}

            {activeTab === "output" && !isRunning && result && (
              <div className="space-y-3">
                {result.timedOut && (
                  <div className="rounded-lg border border-[#ef4444]/35 bg-[#ef4444]/10 p-2.5 text-[#fca5a5]">
                    Execution timed out and the container was terminated.
                  </div>
                )}

                {!result.compileSuccess && result.compileError && (
                  <div>
                    <p className="mb-1 font-medium text-[#fca5a5]">Compilation Error</p>
                    <pre className="max-h-40 overflow-auto rounded-lg border border-[#ef4444]/30 bg-[#090b10] p-2.5 font-mono text-xs text-[#fca5a5]">
                      {result.compileError}
                    </pre>
                  </div>
                )}

                <div>
                  <p className="mb-1 font-medium text-[#9ca3af]">stdout</p>
                  <pre className="max-h-48 min-h-[56px] overflow-auto rounded-lg border border-white/[0.08] bg-[#090b10] p-3 font-mono text-xs text-[#f3f4f6]">
                    {result.stdout || "(empty)"}
                  </pre>
                </div>

                {result.stderr && (
                  <div>
                    <p className="mb-1 font-medium text-[#fca5a5]">stderr</p>
                    <pre className="max-h-40 overflow-auto rounded-lg border border-[#ef4444]/30 bg-[#090b10] p-3 font-mono text-xs text-[#fca5a5]">
                      {result.stderr}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {activeTab === "diagnostics" && (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[#9ca3af]">
                  Client-Side Static Analysis ({activeLanguage?.name ?? selectedLangId})
                </p>
                {!analysis.supported ? (
                  <div className="rounded-lg border border-[#f59e0b]/35 bg-[#f59e0b]/10 p-3 text-xs text-[#fcd34d]">
                    {analysis.unsupportedReason}
                  </div>
                ) : analysis.diagnostics.length === 0 ? (
                  <div className="rounded-lg border border-[#10b981]/35 bg-[#10b981]/10 p-3 text-xs text-[#6ee7b7]">
                    No lexical, syntax, or semantic diagnostics detected.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {analysis.diagnostics.map((d, idx) => (
                      <div
                        key={`${d.stage}-${d.line}-${idx}`}
                        className="rounded-lg border border-[#ef4444]/35 bg-[#ef4444]/10 p-2.5 text-xs text-[#fca5a5]"
                      >
                        <span className="mr-2 rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] uppercase">
                          {d.stage} · Line {d.line}
                        </span>
                        <span>{d.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "tokens" && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#9ca3af]">
                  Lexical Tokens ({analysis.tokens.length}) — Client-Side Static Analysis
                </p>
                {analysis.tokens.length === 0 ? (
                  <p className="text-xs text-[#6b7280]">No tokens found.</p>
                ) : (
                  <div className="max-h-72 overflow-auto rounded-lg border border-white/[0.08]">
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead className="border-b border-white/[0.08] bg-[#161b26] text-[#9ca3af]">
                        <tr>
                          <th className="px-2.5 py-1.5">Line</th>
                          <th className="px-2.5 py-1.5">Type</th>
                          <th className="px-2.5 py-1.5">Lexeme</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05] bg-[#090b10]">
                        {analysis.tokens.map((t, i) => (
                          <tr key={`${t.line}-${t.type}-${i}`}>
                            <td className="px-2.5 py-1 text-[#9ca3af]">{t.line}</td>
                            <td className="px-2.5 py-1 text-[#60a5fa]">{t.type}</td>
                            <td className="px-2.5 py-1 text-[#f3f4f6]">{t.lexeme}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === "parser" && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#9ca3af]">
                  Syntax Parser ({activeLanguage?.name ?? selectedLangId})
                </p>
                <div
                  className={`rounded-lg border p-3 text-xs ${
                    analysis.parserValid
                      ? "border-[#10b981]/35 bg-[#10b981]/10 text-[#6ee7b7]"
                      : "border-[#ef4444]/35 bg-[#ef4444]/10 text-[#fca5a5]"
                  }`}
                >
                  {analysis.parserValid
                    ? "Syntax structure is valid (balanced delimiters and well-formed tokens)."
                    : "Syntax errors detected. Check Diagnostics for line-numbered details."}
                </div>
              </div>
            )}

            {activeTab === "ast" && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#9ca3af]">
                  Abstract Syntax Tree ({activeLanguage?.name ?? selectedLangId})
                </p>
                {analysis.ast ? (
                  <AstTreeView tree={analysis.ast} />
                ) : (
                  <p className="text-xs text-[#6b7280]">No AST nodes generated for current input.</p>
                )}
              </div>
            )}

            {activeTab === "symbolTable" && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#9ca3af]">
                  Symbol Table ({analysis.symbols.length})
                </p>
                {analysis.symbols.length === 0 ? (
                  <p className="text-xs text-[#6b7280]">No symbols declared in current input.</p>
                ) : (
                  <div className="max-h-72 overflow-auto rounded-lg border border-white/[0.08]">
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead className="border-b border-white/[0.08] bg-[#161b26] text-[#9ca3af]">
                        <tr>
                          <th className="px-2.5 py-1.5">ID</th>
                          <th className="px-2.5 py-1.5">Name</th>
                          <th className="px-2.5 py-1.5">Type</th>
                          <th className="px-2.5 py-1.5">Scope</th>
                          <th className="px-2.5 py-1.5">Line</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05] bg-[#090b10]">
                        {analysis.symbols.map((s, idx) => (
                          <tr key={`${s.name}-${s.lineDeclared}-${idx}`}>
                            <td className="px-2.5 py-1 text-[#9ca3af]">#{idx}</td>
                            <td className="px-2.5 py-1 text-[#f3f4f6]">{s.name}</td>
                            <td className="px-2.5 py-1 text-[#67e8f9]">{s.type}</td>
                            <td className="px-2.5 py-1 text-[#9ca3af]">{s.scope}</td>
                            <td className="px-2.5 py-1 text-[#9ca3af]">{s.lineDeclared}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === "semantic" && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#9ca3af]">
                  Semantic Analysis ({activeLanguage?.name ?? selectedLangId})
                </p>
                <div
                  className={`rounded-lg border p-3 text-xs ${
                    analysis.semanticValid
                      ? "border-[#10b981]/35 bg-[#10b981]/10 text-[#6ee7b7]"
                      : "border-[#ef4444]/35 bg-[#ef4444]/10 text-[#fca5a5]"
                  }`}
                >
                  {analysis.semanticValid
                    ? "Semantic checks passed (no redeclarations, invalid control flow, or zero-division detected)."
                    : "Semantic errors detected. Inspect Diagnostics for details."}
                </div>
              </div>
            )}

            {activeTab === "tac" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-[#9ca3af]">
                    Language-Neutral Three-Address Code (TAC)
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyTac()}
                    disabled={analysis.tac.length === 0}
                    className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#090b10] px-2 py-1 text-[11px] text-[#9ca3af] hover:text-white disabled:opacity-40"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedTac ? "Copied" : "Copy TAC"}
                  </button>
                </div>
                {analysis.tac.length === 0 ? (
                  <p className="text-xs text-[#6b7280]">No TAC instructions generated.</p>
                ) : (
                  <pre className="max-h-72 overflow-auto rounded-lg border border-white/[0.08] bg-[#090b10] p-3 font-mono text-xs text-[#6ee7b7]">
                    {analysis.tac.join("\n")}
                  </pre>
                )}
              </div>
            )}

            {activeTab === "compiler" && !isRunning && (
              <div className="space-y-3">
                {!result ? (
                  <div className="flex h-56 flex-col items-center justify-center text-center text-[#9ca3af]">
                    <Terminal className="mb-2 h-8 w-8 opacity-40" />
                    <p className="font-medium text-[#e5e7eb]">No compilation output yet</p>
                    <p className="mt-1 max-w-xs text-xs">
                      Run a program to inspect compiler diagnostics and exit status.
                    </p>
                  </div>
                ) : !result.compileSuccess && result.compileError ? (
                  <div>
                    <p className="mb-1 font-medium text-[#fca5a5]">Compilation Error</p>
                    <pre className="max-h-64 overflow-auto rounded-lg border border-[#ef4444]/30 bg-[#090b10] p-3 font-mono text-xs text-[#fca5a5]">
                      {result.compileError}
                    </pre>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#10b981]/35 bg-[#10b981]/10 p-3 text-xs text-[#6ee7b7]">
                    {result.requiresCompilation
                      ? "Compilation succeeded with zero errors."
                      : `${activeLanguage?.name ?? "This language"} is interpreted (no separate compilation step).`}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
