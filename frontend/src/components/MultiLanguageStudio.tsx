import { useCallback, useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Terminal,
  Trash2,
} from "lucide-react";
import { executeMultiLangCode, fetchLanguageCatalog } from "../api/compilerApi";
import type {
  LanguageCatalogResponse,
  LanguageDescriptor,
  MultiLangExecuteResult,
} from "../types/compiler";

const FALLBACK_STARTER = `// Select a language once the backend language registry loads.\n`;

export function MultiLanguageStudio() {
  const [catalog, setCatalog] = useState<LanguageCatalogResponse | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [selectedLangId, setSelectedLangId] = useState<string>("python");
  const [codeByLang, setCodeByLang] = useState<Record<string, string>>({});
  const [stdin, setStdin] = useState<string>("");

  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<MultiLangExecuteResult | null>(null);
  const [execError, setExecError] = useState<string | null>(null);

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
      {/* Cloud Sandbox Ready Banner */}
      {!loadingCatalog && catalog && catalog.executionEnabled && catalog.sandboxMode === "judge0-api" && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#10b981]/35 bg-[#10b981]/10 px-4 py-3 text-xs text-[#6ee7b7]"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold text-white">Cloud Sandbox Ready</p>
              <p className="mt-0.5 text-xs text-[#a7f3d0]/90">
                Remote execution active for {supportedLanguages.length} languages.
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
        <section className="cb-panel flex flex-col overflow-hidden rounded-xl lg:col-span-7">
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

          <div className="relative min-h-[380px] flex-1 overflow-hidden rounded-b-lg bg-[#0d1117]">
            <Editor
              height="440px"
              language={activeLanguage?.monacoLanguage ?? "plaintext"}
              theme="vs-dark"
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
                  className="h-[440px] w-full resize-none bg-[#0d1117] p-4 font-mono text-sm text-[#e6edf3] focus:outline-none"
                  spellCheck={false}
                />
              }
            />
          </div>
        </section>

        {/* Right Pane: Standard Input & Execution Output */}
        <section className="flex flex-col gap-4 lg:col-span-5">
          {/* Standard Input (stdin) */}
          <div className="cb-panel flex flex-col overflow-hidden rounded-xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#161b26]/70 px-4 py-2">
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
              rows={4}
              className="w-full resize-y bg-[#090b10] p-3 font-mono text-xs text-[#f3f4f6] placeholder-[#6b7280] focus:outline-none"
            />
          </div>

          {/* Output & Errors Panel */}
          <div className="cb-panel flex flex-1 flex-col overflow-hidden rounded-xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#161b26]/70 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#e5e7eb]">
                <Terminal className="h-3.5 w-3.5 text-[#06b6d4]" />
                <span>Execution Output</span>
              </div>
              <button
                type="button"
                onClick={handleClearOutput}
                disabled={!result && !execError}
                className="cb-focus-ring inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#090b10] px-2 py-1 text-[11px] text-[#9ca3af] transition-colors hover:text-[#f3f4f6] disabled:opacity-40"
              >
                <Trash2 className="h-3 w-3" />
                Clear Output
              </button>
            </div>

            <div className="flex-1 space-y-3 p-4 text-xs">
              {execError && (
                <div
                  role="alert"
                  className="rounded border border-[#f85149]/40 bg-[#f85149]/10 p-3 text-[#ff7b72]"
                >
                  <div className="flex items-center gap-2 font-medium">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>Execution Blocked / Error</span>
                  </div>
                  <p className="mt-1">{execError}</p>
                </div>
              )}

              {isRunning && (
                <div className="flex h-40 flex-col items-center justify-center text-[#8b949e]">
                  <Loader2 className="mb-2 h-6 w-6 animate-spin text-[#58a6ff]" />
                  <p>Executing inside isolated sandbox...</p>
                </div>
              )}

              {!isRunning && !result && !execError && (
                <div className="flex h-40 flex-col items-center justify-center text-center text-[#8b949e]">
                  <Terminal className="mb-2 h-7 w-7 opacity-40" />
                  <p className="font-medium text-[#c9d1d9]">
                    {executionEnabled
                      ? "Ready to run"
                      : "Execution unavailable (no active sandbox)"}
                  </p>
                  <p className="mt-1 max-w-xs text-xs">
                    {executionEnabled
                      ? `Click ${activeLanguage?.actionLabel ?? "Run"} to execute ${activeLanguage?.name ?? "code"}.`
                      : "Supported languages are configured, and execution remains disabled until Docker sandboxing is verified."}
                  </p>
                </div>
              )}

              {!isRunning && result && (
                <div className="space-y-3">
                  {/* Execution Metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#30363d] bg-[#0d1117] px-3 py-2 font-mono text-[11px]">
                    <span className="flex items-center gap-1.5">
                      {result.compileSuccess && result.exitCode === 0 && !result.timedOut ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#3fb950]" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 text-[#f85149]" />
                      )}
                      <span>
                        Exit Code: <strong>{result.exitCode ?? "N/A"}</strong>
                      </span>
                    </span>
                    <span className="text-[#8b949e]">
                      {result.executionTimeMs} ms | Sandbox: {result.sandboxMode}
                    </span>
                  </div>

                  {result.timedOut && (
                    <div className="rounded border border-[#f85149]/40 bg-[#f85149]/10 p-2.5 text-[#ff7b72]">
                      Execution timed out and the container was terminated.
                    </div>
                  )}

                  {!result.compileSuccess && result.compileError && (
                    <div>
                      <p className="mb-1 font-medium text-[#ff7b72]">Compilation Error</p>
                      <pre className="max-h-40 overflow-auto rounded border border-[#f85149]/30 bg-[#0d1117] p-2.5 font-mono text-xs text-[#ff7b72]">
                        {result.compileError}
                      </pre>
                    </div>
                  )}

                  <div>
                    <p className="mb-1 font-medium text-[#8b949e]">stdout</p>
                    <pre className="max-h-44 min-h-[48px] overflow-auto rounded border border-[#30363d] bg-[#0d1117] p-2.5 font-mono text-xs text-[#e6edf3]">
                      {result.stdout || "(empty)"}
                    </pre>
                  </div>

                  {result.stderr && (
                    <div>
                      <p className="mb-1 font-medium text-[#ff7b72]">stderr</p>
                      <pre className="max-h-40 overflow-auto rounded border border-[#f85149]/30 bg-[#0d1117] p-2.5 font-mono text-xs text-[#ff7b72]">
                        {result.stderr}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
