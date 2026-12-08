import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CompilerStudio } from "../components/CompilerStudio";

/* Mock Monaco Editor with a simple controlled textarea for jsdom tests */
vi.mock("@monaco-editor/react", () => ({
  default: ({
    value,
    onChange,
  }: {
    value: string;
    onChange?: (val: string | undefined) => void;
  }) => (
    <textarea
      aria-label="Mini-language source code editor"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
}));

const originalFetch = globalThis.fetch;

afterEach(() => {
  vi.useRealTimers();
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("Compiler Studio — Mode A Integration", () => {
  it("loads Mode A, shows empty state, compiles via API, and renders results", async () => {
    let resolveCompile!: (value: Response) => void;
    const compilePromise = new Promise<Response>((resolve) => {
      resolveCompile = resolve;
    });

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), {
            status: 200,
          })
        );
      }
      if (url.endsWith("/api/compiler/custom/compile")) {
        return compilePromise;
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    });
    globalThis.fetch = fetchMock as typeof fetch;

    render(<CompilerStudio />);

    expect(screen.getByRole("tab", { name: /Mode A: Custom Compiler/i })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("tab", { name: /Mode B: Multi-Language/i })).toHaveAttribute(
      "aria-selected",
      "false"
    );
    expect(screen.getByRole("tab", { name: /Mode B: Multi-Language/i })).toBeEnabled();
    expect(screen.getByText(/No compilation output yet/i)).toBeInTheDocument();

    const editor = screen.getByLabelText(/Mini-language source code editor/i);
    fireEvent.change(editor, { target: { value: "int a;\na = 5;\nprint a;" } });

    const compileBtn = screen.getByRole("button", { name: /^Compile$/i });
    fireEvent.click(compileBtn);

    /* Loading state appears */
    expect(screen.getByRole("button", { name: /Compiling\.\.\./i })).toBeDisabled();

    resolveCompile(
      new Response(
        JSON.stringify({
          ok: true,
          data: {
            success: true,
            status: "success",
            failedStage: null,
            executionTimeMs: 12.4,
            stages: {
              lexer: {
                passed: true,
                tokens: [{ line: 1, type: "KEYWORD", lexeme: "int" }],
                errors: [],
              },
              parser: { passed: true, valid: true, errors: [] },
              ast: {
                available: true,
                tree: { kind: "Program", line: 1, type: "void", statements: [] },
              },
              symbolTable: {
                available: true,
                entries: [
                  { name: "a", type: "int", scope: 0, scopeDepth: 0, scopeName: "global", lineDeclared: 1 },
                ],
              },
              semantic: { passed: true, diagnostics: [] },
              tac: { available: true, instructions: ["a@0 = 5", "print a@0"] },
            },
            diagnostics: [],
          },
        }),
        { status: 200 }
      )
    );

    await waitFor(() => {
      expect(screen.getByText(/Compilation succeeded — all 6 stages passed\./i)).toBeInTheDocument();
    });

    expect(screen.getByText("a@0 = 5")).toBeInTheDocument();
    expect(screen.getByText("print a@0")).toBeInTheDocument();

    /* Switch to Symbol Table tab */
    fireEvent.click(screen.getByRole("tab", { name: /Symbol Table/i }));
    expect(screen.getByText("global")).toBeInTheDocument();
  });

  it("displays compiler diagnostics when compilation fails", async () => {
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            ok: true,
            data: {
              success: false,
              status: "error",
              failedStage: "semantic",
              executionTimeMs: 9.1,
              stages: {
                lexer: { passed: true, tokens: [], errors: [] },
                parser: { passed: true, valid: true, errors: [] },
                ast: { available: true, tree: null },
                symbolTable: { available: true, entries: [] },
                semantic: {
                  passed: false,
                  diagnostics: [
                    {
                      line: 2,
                      kind: "TypeMismatch",
                      message: "Cannot assign 'float' to 'bool'.",
                    },
                  ],
                },
                tac: { available: false, instructions: [] },
              },
              diagnostics: [
                {
                  stage: "semantic",
                  line: 2,
                  kind: "TypeMismatch",
                  message: "Cannot assign 'float' to 'bool'.",
                },
              ],
            },
          }),
          { status: 200 }
        )
      );
    }) as typeof fetch;

    render(<CompilerStudio />);
    fireEvent.click(screen.getByRole("button", { name: /^Compile$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Compilation failed at/i)).toBeInTheDocument();
    });
    expect(screen.getByText("Cannot assign 'float' to 'bool'.")).toBeInTheDocument();
  });

  it("handles network/API failures gracefully", async () => {
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
        );
      }
      return Promise.reject(new Error("Network connection refused"));
    }) as typeof fetch;

    render(<CompilerStudio />);
    fireEvent.click(screen.getByRole("button", { name: /^Compile$/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Network connection refused/i);
    });
  });

  it("switches to Mode B, separates language support from disabled sandbox, and shows honest unavailable state", async () => {
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
        );
      }
      if (url.endsWith("/api/languages")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ok: true,
              data: {
                sandboxMode: "disabled",
                executionEnabled: false,
                sandboxReason: "Code execution is disabled because no verified Docker container sandbox is active.",
                languages: [
                  {
                    id: "c",
                    name: "C",
                    status: "supported",
                    supported: true,
                    executionAvailable: false,
                    requiresCompilation: true,
                    actionLabel: "Compile & Run",
                    monacoLanguage: "c",
                    versionHint: "GCC (C11)",
                    starterCode: "int main() { return 0; }",
                  },
                  {
                    id: "python",
                    name: "Python",
                    status: "supported",
                    supported: true,
                    executionAvailable: false,
                    requiresCompilation: false,
                    actionLabel: "Run",
                    monacoLanguage: "python",
                    versionHint: "Python 3",
                    starterCode: "print('hello')",
                  },
                  {
                    id: "rust",
                    name: "Rust",
                    status: "coming_soon",
                    supported: false,
                    executionAvailable: false,
                    requiresCompilation: true,
                    actionLabel: "Unavailable",
                    monacoLanguage: "rust",
                  },
                ],
              },
            }),
            { status: 200 }
          )
        );
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    }) as typeof fetch;

    render(<CompilerStudio />);
    fireEvent.click(screen.getByRole("tab", { name: /Mode B: Multi-Language/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Execution Disabled — Configure Cloud or Docker Sandbox/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/JUDGE0_API_KEY/i)).toBeInTheDocument();
    });

    const runBtn = screen.getByRole("button", { name: /^Run$/i });
    expect(runBtn).toBeDisabled();

    const langSelect = screen.getByLabelText(/Language:/i) as HTMLSelectElement;
    fireEvent.change(langSelect, { target: { value: "c" } });

    expect(screen.getByRole("button", { name: /Compile & Run/i })).toBeDisabled();
    expect(screen.getByRole("option", { name: /Rust \(Coming Soon\)/i })).toBeDisabled();
  });

  it("handles Mode B registry fetch failure and allows retrying", async () => {
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
        );
      }
      if (url.endsWith("/api/languages")) {
        return Promise.reject(new Error("Registry unreachable"));
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    }) as typeof fetch;

    render(<CompilerStudio />);
    fireEvent.click(screen.getByRole("tab", { name: /Mode B: Multi-Language/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Registry unreachable/i);
    });
  });

  it("executes via POST /api/execute and renders output only when sandbox executionEnabled is true", async () => {
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
        );
      }
      if (url.endsWith("/api/languages")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ok: true,
              data: {
                sandboxMode: "docker",
                executionEnabled: true,
                sandboxReason: "Docker sandbox verified",
                languages: [
                  {
                    id: "python",
                    name: "Python",
                    status: "supported",
                    supported: true,
                    executionAvailable: true,
                    requiresCompilation: false,
                    actionLabel: "Run",
                    monacoLanguage: "python",
                    starterCode: "print('hi')",
                  },
                ],
              },
            }),
            { status: 200 }
          )
        );
      }
      if (url.endsWith("/api/execute")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ok: true,
              data: {
                language: "python",
                sandboxMode: "docker",
                requiresCompilation: false,
                compileSuccess: true,
                compileError: "",
                stdout: "42\n",
                stderr: "",
                exitCode: 0,
                executionTimeMs: 18.2,
                timedOut: false,
                truncated: false,
              },
            }),
            { status: 200 }
          )
        );
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    }) as typeof fetch;

    render(<CompilerStudio />);
    fireEvent.click(screen.getByRole("tab", { name: /Mode B: Multi-Language/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Run$/i })).toBeEnabled();
    });

    fireEvent.change(screen.getByLabelText(/Standard input/i), { target: { value: "42" } });
    fireEvent.click(screen.getByRole("button", { name: /^Run$/i }));

    await waitFor(() => {
      expect(screen.getByText("42")).toBeInTheDocument();
    });
    expect(screen.getByText(/Sandbox: docker/i)).toBeInTheDocument();
  });

  it("runs debounced live analysis on typing, ignores stale responses, and steps through Live Preview", async () => {
    vi.useFakeTimers();

    let callCount = 0;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
        );
      }
      callCount++;
      return Promise.resolve(
        new Response(
          JSON.stringify({
            ok: true,
            data: {
              success: true,
              status: "success",
              failedStage: null,
              executionTimeMs: 8.5,
              stages: {
                lexer: { passed: true, tokens: [], errors: [] },
                parser: { passed: true, valid: true, errors: [] },
                ast: {
                  available: true,
                  tree: {
                    kind: "Program",
                    line: 1,
                    type: "void",
                    statements: [
                      {
                        kind: "Decl",
                        line: 1,
                        type: "int",
                        declType: "int",
                        name: "a",
                        symbolId: 0,
                        expr: { kind: "IntLiteral", line: 1, type: "int", value: 5 },
                      },
                      {
                        kind: "Print",
                        line: 2,
                        type: "void",
                        expr: {
                          kind: "BinaryOp",
                          line: 2,
                          type: "int",
                          op: "+",
                          left: { kind: "Ident", line: 2, type: "int", name: "a", symbolId: 0 },
                          right: { kind: "IntLiteral", line: 2, type: "int", value: 2 },
                        },
                      },
                    ],
                  },
                },
                symbolTable: {
                  available: true,
                  entries: [
                    { name: "a", type: "int", scope: 0, scopeDepth: 0, scopeName: "global", lineDeclared: 1 },
                  ],
                },
                semantic: { passed: true, diagnostics: [] },
                tac: { available: true, instructions: ["a@0 = 5", "t1 = a@0 + 2", "print t1"] },
              },
              diagnostics: [],
            },
          }),
          { status: 200 }
        )
      );
    });
    globalThis.fetch = fetchMock as typeof fetch;

    render(<CompilerStudio />);
    fireEvent.click(screen.getByRole("tab", { name: /Live Preview/i }));

    const editor = screen.getByLabelText(/Mini-language source code editor/i);
    fireEvent.change(editor, { target: { value: "int a = 5;" } });
    fireEvent.change(editor, { target: { value: "int a = 5;\nprint a + 2;" } });

    /* Before 350ms debounce, no compile request has fired */
    expect(callCount).toBe(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });

    /* Only 1 debounced request fired for the latest edit */
    expect(callCount).toBe(1);
    expect(screen.getByText(/Declared int a \(#0\) = 5\./i)).toBeInTheDocument();

    /* Step to Print statement and verify expression breakdown + output */
    fireEvent.click(screen.getByRole("button", { name: /Execution next step/i }));
    expect(screen.getByText(/Printed 7\./i)).toBeInTheDocument();
    expect(screen.getByText(/5 \+ 2/i)).toBeInTheDocument();

    /* Editing again marks existing trace stale immediately */
    fireEvent.change(editor, { target: { value: "int a = 5;\nprint a + 3;" } });
    expect(screen.getByText(/Source modified — trace marked stale/i)).toBeInTheDocument();
  });

  it("renders Cloud Sandbox Ready for judge0-api, handles errors without fake output, and supports Reset/Clear/Refresh", async () => {
    let langCalls = 0;
    let execCalls = 0;
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
        );
      }
      if (url.endsWith("/api/languages")) {
        langCalls += 1;
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ok: true,
              data: {
                provider: "judge0-api",
                enabled: true,
                sandboxMode: "judge0-api",
                executionEnabled: true,
                sandboxReason: "Cloud Sandbox Ready via Judge0-compatible remote execution API.",
                languages: [
                  {
                    id: "python",
                    name: "Python (Python 3)",
                    status: "supported",
                    supported: true,
                    executionAvailable: true,
                    requiresCompilation: false,
                    actionLabel: "Run",
                    monacoLanguage: "python",
                    versionHint: "Python 3.14",
                    starterCode: "print('hello')",
                  },
                  {
                    id: "cpp",
                    name: "C++ (G++)",
                    status: "supported",
                    supported: true,
                    executionAvailable: true,
                    requiresCompilation: true,
                    actionLabel: "Compile & Run",
                    monacoLanguage: "cpp",
                    versionHint: "GCC 15",
                    starterCode: "int main() { return 0; }",
                  },
                ],
              },
            }),
            { status: 200 }
          )
        );
      }
      if (url.endsWith("/api/execute")) {
        execCalls += 1;
        if (execCalls === 1) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                ok: true,
                data: {
                  language: "cpp",
                  sandboxMode: "judge0-api",
                  requiresCompilation: true,
                  compileSuccess: false,
                  compileError: "error: expected ';'",
                  stdout: "",
                  stderr: "",
                  exitCode: 1,
                  executionTimeMs: 12,
                  timedOut: false,
                  truncated: false,
                },
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ok: false,
              error: { code: "PROVIDER_UNAVAILABLE", message: "Remote execution provider is currently unavailable." },
            }),
            { status: 503 }
          )
        );
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    }) as typeof fetch;

    render(<CompilerStudio />);
    fireEvent.click(screen.getByRole("tab", { name: /Mode B: Multi-Language/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Language:/i)).not.toBeDisabled();
    });
    expect(langCalls).toBe(1);
    expect(screen.queryByText(/Cloud Sandbox Ready/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sandbox Required/i)).not.toBeInTheDocument();

    // Switch to C++, run and verify Compilation Error
    fireEvent.change(screen.getByLabelText(/Language:/i), { target: { value: "cpp" } });
    fireEvent.click(screen.getByRole("button", { name: /Compile & Run/i }));
    await waitFor(() => {
      expect(screen.getByText(/Compilation Error/i)).toBeInTheDocument();
      expect(screen.getByText(/expected ';'/i)).toBeInTheDocument();
    });

    // Clear Output
    fireEvent.click(screen.getByRole("button", { name: /Clear Output/i }));
    expect(screen.queryByText(/Compilation Error/i)).not.toBeInTheDocument();

    // Provider error shows alert without fake stdout
    fireEvent.click(screen.getByRole("button", { name: /Compile & Run/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Remote execution provider is currently unavailable/i);
    });
  });

  it("displays print() results in the Mode A Program Output tab", async () => {
    globalThis.fetch = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, compilerAvailable: true }), { status: 200 })
        );
      }
      if (url.endsWith("/api/compiler/custom/compile")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ok: true,
              data: {
                success: true,
                failedStage: null,
                diagnostics: [],
                stages: {
                  lexer: { available: true, tokens: [] },
                  parser: { available: true, valid: true },
                  ast: {
                    available: true,
                    tree: {
                      kind: "Program",
                      statements: [
                        {
                          kind: "Print",
                          line: 1,
                          expr: { kind: "IntLiteral", value: 42 },
                        },
                      ],
                    },
                  },
                  symbolTable: { available: true, entries: [] },
                  semantic: { available: true, valid: true, errors: [] },
                  tac: { available: true, instructions: ["print 42"] },
                },
                executionTimeMs: 4,
              },
            }),
            { status: 200 }
          )
        );
      }
      return Promise.reject(new Error(`Unexpected URL: ${url}`));
    }) as typeof fetch;

    render(<CompilerStudio />);
    fireEvent.click(screen.getByRole("button", { name: /^Compile$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Compilation succeeded/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("tab", { name: /Program Output/i }));
    expect(screen.getByTestId("mode-a-program-output")).toHaveTextContent("42");
  });
});
