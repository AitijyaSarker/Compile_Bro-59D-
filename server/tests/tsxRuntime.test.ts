import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_DIR = path.resolve(__dirname, "..");

describe("Live tsx Express Server HTTP Regression (Mode A & Mode B)", () => {
  let child: ChildProcess | null = null;
  let baseUrl = "";

  beforeAll(async () => {
    baseUrl = await new Promise<string>((resolve, reject) => {
      const proc = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], {
        cwd: SERVER_DIR,
        shell: false,
        windowsHide: true,
        env: {
          ...process.env,
          PORT: "0",
          MAX_CODE_BYTES: "128",
          SANDBOX_MODE: "disabled",
          EXECUTION_PROVIDER: "disabled",
          JUDGE0_API_KEY: "",
        },
      });
      child = proc;

      let output = "";
      const timer = setTimeout(() => {
        reject(new Error(`Server failed to start within timeout. Output:\n${output}`));
      }, 10000);

      proc.stdout.on("data", (chunk: Buffer) => {
        output += chunk.toString("utf8");
        const match = output.match(/http:\/\/localhost:(\d+)/);
        if (match) {
          clearTimeout(timer);
          resolve(`http://localhost:${match[1]}`);
        }
      });

      proc.stderr.on("data", (chunk: Buffer) => {
        output += chunk.toString("utf8");
      });

      proc.on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });

      proc.on("exit", (code) => {
        if (!baseUrl) {
          clearTimeout(timer);
          reject(new Error(`Server exited early with code ${code}. Output:\n${output}`));
        }
      });
    });
  }, 15000);

  afterAll(() => {
    if (child && !child.killed) {
      child.kill("SIGKILL");
    }
  });

  it("GET /api/languages returns 200 with executionEnabled=false", async () => {
    const res = await fetch(`${baseUrl}/api/languages`);
    const body = (await res.json()) as {
      ok: boolean;
      data: { sandboxMode: string; executionEnabled: boolean; languages: unknown[] };
    };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.sandboxMode).toBe("disabled");
    expect(body.data.executionEnabled).toBe(false);
    expect(body.data.languages.length).toBe(13);
  });

  it("POST /api/execute returns 503 SANDBOX_UNAVAILABLE when sandbox is disabled", async () => {
    const res = await fetch(`${baseUrl}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "python", code: "print(1)", stdin: "" }),
    });
    const body = (await res.json()) as { ok: boolean; error: { code: string; message: string } };
    expect(res.status).toBe(503);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("SANDBOX_UNAVAILABLE");
  });

  it("POST /api/execute returns 400 for coming-soon, unknown, and invalid inputs", async () => {
    const resSoon = await fetch(`${baseUrl}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "rust", code: "fn main() {}" }),
    });
    const bodySoon = (await resSoon.json()) as { error: { code: string } };
    expect(resSoon.status).toBe(400);
    expect(bodySoon.error.code).toBe("LANGUAGE_COMING_SOON");

    const resUnknown = await fetch(`${baseUrl}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "unknownlang", code: "x" }),
    });
    const bodyUnknown = (await resUnknown.json()) as { error: { code: string } };
    expect(resUnknown.status).toBe(400);
    expect(bodyUnknown.error.code).toBe("UNSUPPORTED_LANGUAGE");

    const resInvalid = await fetch(`${baseUrl}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "python" }),
    });
    const bodyInvalid = (await resInvalid.json()) as { error: { code: string } };
    expect(resInvalid.status).toBe(400);
    expect(bodyInvalid.error.code).toBe("INVALID_CODE");
  });

  it("POST /api/execute returns 413 INPUT_TOO_LARGE for oversized code", async () => {
    const res = await fetch(`${baseUrl}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "python", code: "a".repeat(256) }),
    });
    const body = (await res.json()) as { ok: boolean; error: { code: string } };
    expect(res.status).toBe(413);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("INPUT_TOO_LARGE");
  });

  it("POST /api/compiler/custom/compile (Mode A) returns 200 with real TAC", async () => {
    const res = await fetch(`${baseUrl}/api/compiler/custom/compile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "int x;\nx = 5;\nprint x;" }),
    });
    const body = (await res.json()) as {
      ok: boolean;
      data: { success: boolean; stages: { tac: { instructions: string[] } } };
    };
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.success).toBe(true);
    expect(body.data.stages.tac.instructions).toEqual(["x@0 = 5", "print x@0"]);
  });
});
