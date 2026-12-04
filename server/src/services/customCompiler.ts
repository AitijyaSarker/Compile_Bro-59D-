import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { ServerConfig } from "../config.js";
import type {
  CustomCompileResult,
  RawCompilerOutput,
  UnifiedDiagnostic,
} from "../types/compiler.js";

export class CompilerProcessError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function buildMinimalEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  if (process.env.PATH) env.PATH = process.env.PATH;
  if (process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
  if (process.env.SYSTEMROOT) env.SYSTEMROOT = process.env.SYSTEMROOT;
  return env;
}

function mapRawToResult(raw: RawCompilerOutput, executionTimeMs: number): CustomCompileResult {
  const lexerPassed = raw.lexicalErrors.length === 0 && raw.failedStage !== "lexical";
  const parserPassed =
    lexerPassed && raw.parserStatus.valid && raw.parserStatus.errors.length === 0;
  const semanticAvailable = parserPassed;
  const semanticPassed =
    semanticAvailable && raw.semanticDiagnostics.length === 0 && raw.failedStage !== "semantic";

  const diagnostics: UnifiedDiagnostic[] = [
    ...raw.lexicalErrors.map((e) => ({
      stage: "lexical" as const,
      line: e.line,
      kind: e.kind || "LexicalError",
      message: e.message,
    })),
    ...raw.parserStatus.errors.map((e) => ({
      stage: "syntax" as const,
      line: e.line,
      kind: "SyntaxError",
      message: e.message,
    })),
    ...raw.semanticDiagnostics.map((e) => ({
      stage: "semantic" as const,
      line: e.line,
      kind: e.kind || "SemanticError",
      message: e.message,
    })),
  ];

  return {
    success: raw.success,
    status: raw.success ? "success" : "error",
    failedStage: raw.failedStage,
    executionTimeMs,
    stages: {
      lexer: {
        passed: lexerPassed,
        tokens: raw.tokens,
        errors: raw.lexicalErrors,
      },
      parser: {
        passed: parserPassed,
        valid: raw.parserStatus.valid,
        errors: raw.parserStatus.errors,
      },
      ast: {
        available: parserPassed && raw.ast !== null,
        tree: raw.ast,
      },
      symbolTable: {
        available: semanticAvailable,
        entries: raw.symbolTable,
      },
      semantic: {
        passed: semanticPassed,
        diagnostics: raw.semanticDiagnostics,
      },
      tac: {
        available: raw.success,
        instructions: raw.tac,
      },
    },
    diagnostics,
  };
}

export async function compileCustomSource(
  source: string,
  config: ServerConfig
): Promise<CustomCompileResult> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "compilebro-cc-"));
  const inputPath = path.join(tmpDir, "source.mc");
  const start = performance.now();

  try {
    await fs.writeFile(inputPath, source, "utf8");

    const { stdout, exitCode } = await new Promise<{
      stdout: string;
      stderr: string;
      exitCode: number | null;
    }>((resolve, reject) => {
      const child = spawn(config.compilerBin, ["--json", inputPath], {
        cwd: tmpDir,
        shell: false,
        windowsHide: true,
        env: buildMinimalEnv(),
      });

      let stdoutBuf = "";
      let stderrBuf = "";
      let totalBytes = 0;
      let settled = false;

      const finishReject = (err: CompilerProcessError) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      };

      const timer = setTimeout(() => {
        try {
          child.kill("SIGKILL");
        } catch {
          /* ignore */
        }
        finishReject(
          new CompilerProcessError(
            504,
            "COMPILE_TIMEOUT",
            `Compilation exceeded the ${config.compileTimeoutMs}ms time limit.`
          )
        );
      }, config.compileTimeoutMs);

      child.stdout.on("data", (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes > config.maxOutputBytes) {
          try {
            child.kill("SIGKILL");
          } catch {
            /* ignore */
          }
          finishReject(
            new CompilerProcessError(
              502,
              "OUTPUT_LIMIT_EXCEEDED",
              "Compiler output exceeded the allowed buffer limit."
            )
          );
          return;
        }
        stdoutBuf += chunk.toString("utf8");
      });

      child.stderr.on("data", (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes > config.maxOutputBytes) {
          try {
            child.kill("SIGKILL");
          } catch {
            /* ignore */
          }
          finishReject(
            new CompilerProcessError(
              502,
              "OUTPUT_LIMIT_EXCEEDED",
              "Compiler error output exceeded the allowed buffer limit."
            )
          );
          return;
        }
        stderrBuf += chunk.toString("utf8");
      });

      child.on("error", () => {
        finishReject(
          new CompilerProcessError(
            500,
            "COMPILER_UNAVAILABLE",
            "Custom compiler executable could not be started."
          )
        );
      });

      child.on("close", (code) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ stdout: stdoutBuf, stderr: stderrBuf, exitCode: code });
      });
    });

    /* Exit code 0 = compiled, 1 = user source error, 2+ or null = internal/CLI failure */
    if (exitCode !== 0 && exitCode !== 1) {
      throw new CompilerProcessError(
        502,
        "COMPILER_PROCESS_FAILED",
        "Custom compiler process terminated unexpectedly."
      );
    }

    let parsed: RawCompilerOutput;
    try {
      parsed = JSON.parse(stdout) as RawCompilerOutput;
    } catch {
      throw new CompilerProcessError(
        502,
        "INVALID_COMPILER_OUTPUT",
        "Custom compiler returned malformed output."
      );
    }

    const elapsedMs = Math.round((performance.now() - start) * 100) / 100;
    return mapRawToResult(parsed, elapsedMs);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {
      /* best-effort cleanup */
    });
  }
}
