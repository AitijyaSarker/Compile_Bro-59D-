import type { ExecutionCommandSpec, SupportedLanguageId } from "../adapters/types.js";

export type SandboxMode = "disabled" | "docker";

export interface SandboxStatus {
  mode: SandboxMode;
  executionEnabled: boolean;
  reason: string;
}

export interface SandboxRunRequest {
  language: SupportedLanguageId;
  code: string;
  stdin: string;
  spec: ExecutionCommandSpec;
  maxOutputBytes: number;
}

export interface SandboxRunResult {
  language: SupportedLanguageId;
  sandboxMode: SandboxMode;
  requiresCompilation: boolean;
  compileSuccess: boolean;
  compileError: string;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  executionTimeMs: number;
  timedOut: boolean;
  truncated: boolean;
}

export interface SandboxExecutor {
  getStatus(): Promise<SandboxStatus>;
  execute(request: SandboxRunRequest): Promise<SandboxRunResult>;
}

export const RUNNER_ERROR_BRAND = Symbol.for("compilebro.runnerError");

const ALLOWED_RUNNER_STATUS_CODES = new Set([400, 413, 429, 503]);

export interface RunnerErrorLike {
  statusCode: number;
  code: string;
  message: string;
}

export function isRunnerError(err: unknown): err is Error & RunnerErrorLike {
  if (!(err instanceof Error)) return false;
  const candidate = err as unknown as Record<string | symbol, unknown>;
  return (
    candidate[RUNNER_ERROR_BRAND] === true &&
    typeof candidate.statusCode === "number" &&
    ALLOWED_RUNNER_STATUS_CODES.has(candidate.statusCode) &&
    typeof candidate.code === "string" &&
    candidate.code.length > 0
  );
}

export class SandboxUnavailableError extends Error {
  readonly [RUNNER_ERROR_BRAND] = true;
  readonly statusCode = 503;
  readonly code = "SANDBOX_UNAVAILABLE";

  constructor(message: string) {
    super(message);
    this.name = "SandboxUnavailableError";
  }
}
