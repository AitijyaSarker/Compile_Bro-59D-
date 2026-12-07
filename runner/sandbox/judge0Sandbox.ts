import { getJudge0LanguageEntry } from "./judge0LanguageMap.js";
import {
  ProviderExecutionError,
  SandboxUnavailableError,
  type SandboxExecutor,
  type SandboxRunRequest,
  type SandboxRunResult,
  type SandboxStatus,
} from "./types.js";

export interface Judge0SandboxOptions {
  apiUrl: string;
  apiKey: string;
  rapidApiHost?: string;
  timeoutMs?: number;
  pollIntervalMs?: number;
  fetchImpl?: typeof fetch;
}

interface Judge0SubmissionResponse {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  exit_code?: number | null;
  status?: {
    id?: number;
    description?: string;
  };
}

function encodeBase64(text: string): string {
  return Buffer.from(text, "utf8").toString("base64");
}

function decodeBase64(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return Buffer.from(value, "base64").toString("utf8");
  } catch {
    return "";
  }
}

function truncateOutput(text: string, maxBytes: number): { value: string; truncated: boolean } {
  const buf = Buffer.from(text, "utf8");
  if (buf.length <= maxBytes) {
    return { value: text, truncated: false };
  }
  return {
    value: buf.subarray(0, maxBytes).toString("utf8"),
    truncated: true,
  };
}

function isValidHttpUrl(rawUrl: string): boolean {
  if (!rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export class Judge0Sandbox implements SandboxExecutor {
  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly rapidApiHost: string;
  private readonly timeoutMs: number;
  private readonly pollIntervalMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: Judge0SandboxOptions) {
    this.apiUrl = options.apiUrl.trim().replace(/\/+$/, "");
    this.apiKey = options.apiKey.trim();
    this.rapidApiHost = (options.rapidApiHost ?? "").trim();
    this.timeoutMs = Math.max(1000, options.timeoutMs ?? 15000);
    this.pollIntervalMs = Math.max(50, options.pollIntervalMs ?? 350);
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  isConfigured(): boolean {
    return isValidHttpUrl(this.apiUrl) && this.apiKey.length > 0;
  }

  async getStatus(): Promise<SandboxStatus> {
    if (!isValidHttpUrl(this.apiUrl)) {
      return {
        mode: "disabled",
        provider: "disabled",
        enabled: false,
        executionEnabled: false,
        reason:
          "Remote execution disabled: set a valid JUDGE0_API_URL and JUDGE0_API_KEY in server/.env, or enable a verified Docker sandbox.",
      };
    }

    if (!this.apiKey) {
      return {
        mode: "disabled",
        provider: "disabled",
        enabled: false,
        executionEnabled: false,
        reason:
          "Remote execution disabled: JUDGE0_API_KEY is not configured in server/.env. Add JUDGE0_API_KEY or start a verified Docker sandbox.",
      };
    }

    return {
      mode: "judge0-api",
      provider: "judge0-api",
      enabled: true,
      executionEnabled: true,
      reason: "Cloud Sandbox Ready via Judge0-compatible remote execution API.",
    };
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Auth-Token": this.apiKey,
    };
    if (this.rapidApiHost) {
      headers["X-RapidAPI-Host"] = this.rapidApiHost;
      headers["X-RapidAPI-Key"] = this.apiKey;
    }
    return headers;
  }

  private async fetchWithTimeout(url: string, init: RequestInit, deadlineMs: number): Promise<Response> {
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs <= 0) {
      throw new ProviderExecutionError(
        504,
        "PROVIDER_TIMEOUT",
        "Remote execution provider timed out."
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remainingMs);
    try {
      return await this.fetchImpl(url, { ...init, signal: controller.signal });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new ProviderExecutionError(
          504,
          "PROVIDER_TIMEOUT",
          "Remote execution provider timed out."
        );
      }
      throw new ProviderExecutionError(
        502,
        "PROVIDER_UNAVAILABLE",
        "Failed to reach remote execution provider."
      );
    } finally {
      clearTimeout(timer);
    }
  }

  private assertOkResponse(res: Response): void {
    if (res.ok) return;
    if (res.status === 401 || res.status === 403) {
      throw new ProviderExecutionError(
        502,
        "PROVIDER_AUTH_FAILED",
        "Remote execution provider rejected API credentials."
      );
    }
    if (res.status === 429) {
      throw new ProviderExecutionError(
        429,
        "PROVIDER_RATE_LIMITED",
        "Remote execution provider rate limit reached. Please retry shortly."
      );
    }
    if (res.status >= 500) {
      throw new ProviderExecutionError(
        503,
        "PROVIDER_UNAVAILABLE",
        "Remote execution provider is currently unavailable."
      );
    }
    throw new ProviderExecutionError(
      502,
      "PROVIDER_ERROR",
      `Remote execution provider returned HTTP ${res.status}.`
    );
  }

  async execute(request: SandboxRunRequest): Promise<SandboxRunResult> {
    const status = await this.getStatus();
    if (!status.executionEnabled) {
      throw new SandboxUnavailableError(status.reason);
    }

    const langEntry = getJudge0LanguageEntry(request.language);
    if (!langEntry) {
      throw new ProviderExecutionError(
        400,
        "UNSUPPORTED_LANGUAGE",
        `Language '${request.language}' is not mapped for remote execution.`
      );
    }

    const deadlineMs = Date.now() + this.timeoutMs;
    const startedAt = Date.now();

    const submitUrl = `${this.apiUrl}/submissions?base64_encoded=true&wait=true`;
    const submitRes = await this.fetchWithTimeout(
      submitUrl,
      {
        method: "POST",
        headers: this.buildHeaders(),
        body: JSON.stringify({
          language_id: langEntry.judge0Id,
          source_code: encodeBase64(request.code),
          stdin: encodeBase64(request.stdin),
        }),
      },
      deadlineMs
    );
    this.assertOkResponse(submitRes);

    let payload = (await submitRes.json()) as Judge0SubmissionResponse;

    /* Fallback bounded polling if provider returned a token while still queued/processing */
    while (
      payload.token &&
      (!payload.status || typeof payload.status.id !== "number" || payload.status.id <= 2)
    ) {
      const remainingMs = deadlineMs - Date.now();
      if (remainingMs <= 0) {
        throw new ProviderExecutionError(
          504,
          "PROVIDER_TIMEOUT",
          "Remote execution timed out while waiting for submission result."
        );
      }

      await new Promise((resolve) =>
        setTimeout(resolve, Math.min(this.pollIntervalMs, remainingMs))
      );

      const pollUrl = `${this.apiUrl}/submissions/${encodeURIComponent(payload.token)}?base64_encoded=true`;
      const pollRes = await this.fetchWithTimeout(
        pollUrl,
        {
          method: "GET",
          headers: this.buildHeaders(),
        },
        deadlineMs
      );
      this.assertOkResponse(pollRes);
      payload = (await pollRes.json()) as Judge0SubmissionResponse;
    }

    const statusId = payload.status?.id ?? 3;
    const statusDesc = payload.status?.description ?? "";

    const rawStdout = decodeBase64(payload.stdout);
    const rawStderr = decodeBase64(payload.stderr);
    const rawCompileOutput = decodeBase64(payload.compile_output);
    const rawMessage = decodeBase64(payload.message);

    const outTrunc = truncateOutput(rawStdout, request.maxOutputBytes);
    const errText = rawStderr || (statusId >= 7 && rawMessage ? `${statusDesc}: ${rawMessage}` : "");
    const errTrunc = truncateOutput(errText, request.maxOutputBytes);
    const compTrunc = truncateOutput(rawCompileOutput, request.maxOutputBytes);

    const isCompileError = statusId === 6;
    const isTimedOut = statusId === 5;
    const parsedTimeSec = payload.time ? Number.parseFloat(payload.time) : Number.NaN;
    const executionTimeMs = Number.isFinite(parsedTimeSec)
      ? Math.max(0, Math.round(parsedTimeSec * 1000))
      : Math.max(1, Date.now() - startedAt);

    let exitCode: number | null = payload.exit_code ?? null;
    if (exitCode === null) {
      exitCode = statusId === 3 ? 0 : isTimedOut ? null : 1;
    }

    return {
      language: request.language,
      sandboxMode: "judge0-api",
      requiresCompilation: langEntry.requiresCompilation,
      compileSuccess: !isCompileError,
      compileError: isCompileError ? compTrunc.value || statusDesc || "Compilation failed." : "",
      stdout: outTrunc.value,
      stderr: errTrunc.value,
      exitCode,
      executionTimeMs,
      timedOut: isTimedOut,
      truncated: outTrunc.truncated || errTrunc.truncated || compTrunc.truncated,
    };
  }
}
