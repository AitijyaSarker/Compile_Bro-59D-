import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    expect(screen.getByRole("tab", { name: /Mode B: Multi-Language/i })).toBeDisabled();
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
});
