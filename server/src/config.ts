import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..", "..");

const defaultBinary =
  process.platform === "win32"
    ? path.join(ROOT_DIR, "build", "compilebro_cc.exe")
    : path.join(ROOT_DIR, "build", "compilebro_cc");

export interface ServerConfig {
  port: number;
  corsOrigin: string;
  compilerBin: string;
  maxSourceBytes: number;
  compileTimeoutMs: number;
  maxOutputBytes: number;
}

export function loadConfig(overrides: Partial<ServerConfig> = {}): ServerConfig {
  return {
    port: Number(process.env.PORT) || 4000,
    corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
    compilerBin: process.env.COMPILER_BIN || defaultBinary,
    maxSourceBytes: Number(process.env.MAX_SOURCE_BYTES) || 64 * 1024,
    compileTimeoutMs: Number(process.env.COMPILE_TIMEOUT_MS) || 5000,
    maxOutputBytes: Number(process.env.MAX_OUTPUT_BYTES) || 512 * 1024,
    ...overrides,
  };
}
