import { getSupportedAdapter, isComingSoonLanguage, listLanguages } from "./registry.js";
import type { LanguageDescriptor, SupportedLanguageId } from "./adapters/types.js";
import { getJudge0LanguageEntry } from "./sandbox/judge0LanguageMap.js";
import {
  RUNNER_ERROR_BRAND,
  SandboxUnavailableError,
  type SandboxExecutor,
  type SandboxRunResult,
  type SandboxStatus,
} from "./sandbox/types.js";

export class JobValidationError extends Error {
  readonly [RUNNER_ERROR_BRAND] = true;
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "JobValidationError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface ExecutionJobInput {
  language: string;
  code: string;
  stdin?: string;
}

export interface JobManagerOptions {
  sandbox: SandboxExecutor;
  maxCodeBytes?: number;
  maxStdinBytes?: number;
  maxOutputBytes?: number;
  maxConcurrentJobs?: number;
}

export class ExecutionJobManager {
  private readonly sandbox: SandboxExecutor;
  private readonly maxCodeBytes: number;
  private readonly maxStdinBytes: number;
  private readonly maxOutputBytes: number;
  private readonly maxConcurrentJobs: number;
  private activeJobs = 0;

  constructor(options: JobManagerOptions) {
    this.sandbox = options.sandbox;
    this.maxCodeBytes = options.maxCodeBytes ?? 64 * 1024;
    this.maxStdinBytes = options.maxStdinBytes ?? 64 * 1024;
    this.maxOutputBytes = options.maxOutputBytes ?? 128 * 1024;
    this.maxConcurrentJobs = options.maxConcurrentJobs ?? 4;
  }

  async getLanguageCatalog(): Promise<{
    sandbox: SandboxStatus;
    languages: LanguageDescriptor[];
  }> {
    const sandbox = await this.sandbox.getStatus();
    return {
      sandbox,
      languages: listLanguages(sandbox),
    };
  }

  async submit(input: ExecutionJobInput): Promise<SandboxRunResult> {
    const status = await this.sandbox.getStatus();
    const judge0Active = status.mode === "judge0-api" && status.executionEnabled;
    const adapter = getSupportedAdapter(input.language);
    const judge0Entry = judge0Active ? getJudge0LanguageEntry(input.language) : undefined;

    if (!judge0Entry) {
      if (isComingSoonLanguage(input.language)) {
        throw new JobValidationError(
          400,
          "LANGUAGE_COMING_SOON",
          `Language '${input.language}' is marked as coming soon and is not yet available.`
        );
      }

      if (!adapter) {
        throw new JobValidationError(
          400,
          "UNSUPPORTED_LANGUAGE",
          `Language '${input.language}' is not supported.`
        );
      }
    }

    const codeBytes = Buffer.byteLength(input.code, "utf8");
    if (codeBytes > this.maxCodeBytes) {
      throw new JobValidationError(
        413,
        "INPUT_TOO_LARGE",
        `Source code exceeds the ${this.maxCodeBytes} byte limit.`
      );
    }

    const stdin = input.stdin ?? "";
    const stdinBytes = Buffer.byteLength(stdin, "utf8");
    if (stdinBytes > this.maxStdinBytes) {
      throw new JobValidationError(
        413,
        "INPUT_TOO_LARGE",
        `Standard input exceeds the ${this.maxStdinBytes} byte limit.`
      );
    }

    if (!status.executionEnabled) {
      throw new SandboxUnavailableError(status.reason);
    }

    if (this.activeJobs >= this.maxConcurrentJobs) {
      throw new JobValidationError(
        429,
        "QUEUE_FULL",
        "Execution queue is currently full. Please retry shortly."
      );
    }

    const spec = adapter
      ? adapter.buildSpec()
      : { entryFile: "main", runCmd: [], runTimeoutMs: 5000 };

    this.activeJobs++;
    try {
      return await this.sandbox.execute({
        language: (adapter?.id ?? input.language) as SupportedLanguageId,
        code: input.code,
        stdin,
        spec,
        maxOutputBytes: this.maxOutputBytes,
      });
    } finally {
      this.activeJobs--;
    }
  }
}
