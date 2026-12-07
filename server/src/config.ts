import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  ExecutionProviderType,
  SandboxExecutor,
  SandboxMode,
} from "../../runner/sandbox/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..", "..");

const defaultBinary =
  process.platform === "win32"
    ? path.join(ROOT_DIR, "build", "compilebro_cc.exe")
    : path.join(ROOT_DIR, "build", "compilebro_cc");

export const DEFAULT_JUDGE0_API_URL = "https://api.onlinecompiler.io/api/judge0";

export interface ServerConfig {
  port: number;
  corsOrigin: string;
  compilerBin: string;
  maxSourceBytes: number;
  compileTimeoutMs: number;
  maxOutputBytes: number;
  executionProvider: ExecutionProviderType;
  judge0ApiUrl: string;
  judge0ApiKey: string;
  judge0RapidApiHost: string;
  executionTimeoutMs: number;
  sandboxMode: SandboxMode;
  dockerSandboxImage: string;
  dockerExecutionApproved: boolean;
  maxCodeBytes: number;
  maxStdinBytes: number;
  maxConcurrentJobs: number;
  sandboxExecutor?: SandboxExecutor;
  fetchImpl?: typeof fetch;
}

function parseExecutionProvider(
  rawProvider: string | undefined,
  sandboxMode: SandboxMode
): ExecutionProviderType {
  if (rawProvider === "judge0-api" || rawProvider === "docker" || rawProvider === "auto") {
    return rawProvider;
  }
  if (rawProvider === "disabled") {
    return "disabled";
  }
  return sandboxMode === "docker" ? "docker" : "disabled";
}

export function loadConfig(overrides: Partial<ServerConfig> = {}): ServerConfig {
  const rawMode = process.env.SANDBOX_MODE;
  const sandboxMode: SandboxMode = rawMode === "docker" ? "docker" : "disabled";
  const parsedPort =
    process.env.PORT !== undefined && process.env.PORT !== ""
      ? Number(process.env.PORT)
      : 4000;

  return {
    port: Number.isNaN(parsedPort) ? 4000 : parsedPort,
    corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
    compilerBin: process.env.COMPILER_BIN || defaultBinary,
    maxSourceBytes: Number(process.env.MAX_SOURCE_BYTES) || 64 * 1024,
    compileTimeoutMs: Number(process.env.COMPILE_TIMEOUT_MS) || 5000,
    maxOutputBytes: Number(process.env.MAX_OUTPUT_BYTES) || 512 * 1024,
    executionProvider: parseExecutionProvider(process.env.EXECUTION_PROVIDER, sandboxMode),
    judge0ApiUrl: process.env.JUDGE0_API_URL ?? DEFAULT_JUDGE0_API_URL,
    judge0ApiKey: process.env.JUDGE0_API_KEY || "",
    judge0RapidApiHost: process.env.JUDGE0_RAPIDAPI_HOST || "",
    executionTimeoutMs: Number(process.env.EXECUTION_TIMEOUT_MS) || 15000,
    sandboxMode,
    dockerSandboxImage: process.env.DOCKER_SANDBOX_IMAGE || "",
    dockerExecutionApproved: process.env.DOCKER_EXECUTION_APPROVED === "true",
    maxCodeBytes: Number(process.env.MAX_CODE_BYTES) || 64 * 1024,
    maxStdinBytes: Number(process.env.MAX_STDIN_BYTES) || 64 * 1024,
    maxConcurrentJobs: Number(process.env.MAX_CONCURRENT_JOBS) || 4,
    ...overrides,
  };
}
