import request from "supertest";
import { describe, expect, it } from "vitest";
import { DockerSandbox } from "../../runner/sandbox/dockerSandbox.js";
import type { SandboxExecutor } from "../../runner/sandbox/types.js";
import { createApp } from "../src/app.js";

describe("CompileBRO Phase 4 Safe Foundation — Languages & Fail-Closed Execution API", () => {
  const app = createApp();

  it("GET /api/languages separates language support from execution availability", async () => {
    const res = await request(app).get("/api/languages");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.sandboxMode).toBe("disabled");
    expect(res.body.data.executionEnabled).toBe(false);

    const languages = res.body.data.languages as Array<{
      id: string;
      status: string;
      supported: boolean;
      executionAvailable: boolean;
      requiresCompilation: boolean;
      actionLabel: string;
    }>;

    const supported = languages.filter((l) => l.supported);
    const comingSoon = languages.filter((l) => !l.supported);

    expect(supported.map((l) => l.id)).toEqual(["c", "cpp", "python", "java", "javascript"]);
    for (const lang of supported) {
      expect(lang.status).toBe("supported");
      expect(lang.executionAvailable).toBe(false);
    }

    expect(supported.find((l) => l.id === "python")?.actionLabel).toBe("Run");
    expect(supported.find((l) => l.id === "c")?.actionLabel).toBe("Compile & Run");

    expect(comingSoon.length).toBe(8);
    for (const lang of comingSoon) {
      expect(lang.status).toBe("coming_soon");
      expect(lang.executionAvailable).toBe(false);
      expect(lang.actionLabel).toBe("Unavailable");
    }
  });

  it("POST /api/execute fails closed with 503 SANDBOX_UNAVAILABLE for supported languages", async () => {
    for (const lang of ["c", "cpp", "python", "java", "javascript"]) {
      const res = await request(app)
        .post("/api/execute")
        .send({ language: lang, code: "print('hi')", stdin: "" });

      expect(res.status).toBe(503);
      expect(res.body.ok).toBe(false);
      expect(res.body.error.code).toBe("SANDBOX_UNAVAILABLE");
    }
  });

  it("POST /api/execute rejects coming-soon languages with 400 LANGUAGE_COMING_SOON", async () => {
    const res = await request(app)
      .post("/api/execute")
      .send({ language: "rust", code: "fn main() {}" });

    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.error.code).toBe("LANGUAGE_COMING_SOON");
  });

  it("POST /api/execute rejects unknown languages with 400 UNSUPPORTED_LANGUAGE", async () => {
    const res = await request(app)
      .post("/api/execute")
      .send({ language: "brainfuck", code: "+++" });

    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.error.code).toBe("UNSUPPORTED_LANGUAGE");
  });

  it("POST /api/execute validates body fields (missing language/code, invalid stdin)", async () => {
    const res1 = await request(app).post("/api/execute").send({ code: "x" });
    expect(res1.status).toBe(400);
    expect(res1.body.error.code).toBe("INVALID_LANGUAGE");

    const res2 = await request(app).post("/api/execute").send({ language: "python" });
    expect(res2.status).toBe(400);
    expect(res2.body.error.code).toBe("INVALID_CODE");

    const res3 = await request(app)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)", stdin: 123 });
    expect(res3.status).toBe(400);
    expect(res3.body.error.code).toBe("INVALID_STDIN");
  });

  it("POST /api/execute rejects oversized code and stdin with 413 INPUT_TOO_LARGE", async () => {
    const smallLimitApp = createApp({ maxCodeBytes: 32, maxStdinBytes: 16 });

    const resCode = await request(smallLimitApp)
      .post("/api/execute")
      .send({ language: "python", code: "x".repeat(64) });
    expect(resCode.status).toBe(413);
    expect(resCode.body.error.code).toBe("INPUT_TOO_LARGE");

    const resStdin = await request(smallLimitApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)", stdin: "y".repeat(32) });
    expect(resStdin.status).toBe(413);
    expect(resStdin.body.error.code).toBe("INPUT_TOO_LARGE");
  });

  it("DockerSandbox remains fail-closed until approved and builds hardened container flags", async () => {
    const dockerApp = createApp({
      sandboxMode: "docker",
      dockerSandboxImage: "compilebro-sandbox:test",
      dockerExecutionApproved: false,
    });

    const langRes = await request(dockerApp).get("/api/languages");
    expect(langRes.status).toBe(200);
    expect(langRes.body.data.executionEnabled).toBe(false);

    const execRes = await request(dockerApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)" });
    expect(execRes.status).toBe(503);
    expect(execRes.body.error.code).toBe("SANDBOX_UNAVAILABLE");

    const args = DockerSandbox.buildContainerRunArgs({
      image: "compilebro-sandbox:test",
      workDirMount: "/tmp/job-1",
      command: ["python3", "-I", "main.py"],
    });
    expect(args).toContain("--network=none");
    expect(args).toContain("--read-only");
    expect(args).toContain("--cap-drop=ALL");
    expect(args).toContain("--security-opt=no-new-privileges");
    expect(args).toContain("--memory=128m");
    expect(args).toContain("--pids-limit=64");
    expect(args).toContain("65534:65534");
  });

  it("ExecutionJobManager enforces maxConcurrentJobs limit (429 QUEUE_FULL)", async () => {
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    let notifyEntered!: () => void;
    const enteredGate = new Promise<void>((resolve) => {
      notifyEntered = resolve;
    });

    const mockPluggableSandbox: SandboxExecutor = {
      async getStatus() {
        return { mode: "docker", executionEnabled: true, reason: "test-mock" };
      },
      async execute(req) {
        notifyEntered();
        await firstGate;
        return {
          language: req.language,
          sandboxMode: "docker",
          requiresCompilation: false,
          compileSuccess: true,
          compileError: "",
          stdout: "ok",
          stderr: "",
          exitCode: 0,
          executionTimeMs: 1,
          timedOut: false,
          truncated: false,
        };
      },
    };

    const limitedApp = createApp({
      maxConcurrentJobs: 1,
      sandboxExecutor: mockPluggableSandbox,
    });

    const firstReq = request(limitedApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)" })
      .then((r) => r);

    await enteredGate;

    const secondRes = await request(limitedApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(2)" });
    expect(secondRes.status).toBe(429);
    expect(secondRes.body.error.code).toBe("QUEUE_FULL");

    releaseFirst();
    const firstRes = await firstReq;
    expect(firstRes.status).toBe(200);
    expect(firstRes.body.data.stdout).toBe("ok");
  });
});
