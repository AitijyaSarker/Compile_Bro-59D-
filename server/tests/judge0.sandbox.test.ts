import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";

function b64(text: string): string {
  return Buffer.from(text, "utf8").toString("base64");
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Judge0-Compatible Remote Execution Provider", () => {
  it("remains disabled when judge0-api has no API key or invalid URL", async () => {
    const noKeyApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "",
    });
    const langRes = await request(noKeyApp).get("/api/languages");
    expect(langRes.status).toBe(200);
    expect(langRes.body.data.enabled).toBe(false);
    expect(langRes.body.data.executionEnabled).toBe(false);
    expect(langRes.body.data.provider).toBe("disabled");

    const execRes = await request(noKeyApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)" });
    expect(execRes.status).toBe(503);
    expect(execRes.body.error.code).toBe("SANDBOX_UNAVAILABLE");

    const badUrlApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "not-a-url",
      judge0ApiKey: "secret-test-key",
    });
    const badUrlRes = await request(badUrlApp).get("/api/languages");
    expect(badUrlRes.body.data.executionEnabled).toBe(false);
  });

  it("reports ready when valid URL and key are configured, and never leaks the key", async () => {
    const secretKey = "super-secret-judge0-key-123";
    const app = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: secretKey,
    });

    const res = await request(app).get("/api/languages");
    expect(res.status).toBe(200);
    expect(res.body.data.provider).toBe("judge0-api");
    expect(res.body.data.enabled).toBe(true);
    expect(res.body.data.executionEnabled).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain(secretKey);

    const langs = res.body.data.languages as Array<{ id: string; executionAvailable: boolean }>;
    expect(langs.some((l) => l.id === "go" && l.executionAvailable)).toBe(true);
    expect(langs.some((l) => l.id === "rust" && l.executionAvailable)).toBe(true);
    expect(langs.some((l) => l.id === "typescript" && l.executionAvailable)).toBe(true);
  });

  it("sends Base64-encoded code/stdin and auth headers (including optional RapidAPI) and returns stdout", async () => {
    const secretKey = "secret-token-abc";
    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};
    let capturedBody: Record<string, unknown> = {};

    const mockFetch: typeof fetch = vi.fn(async (input, init) => {
      capturedUrl = String(input);
      capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
      capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      return jsonResponse({
        stdout: b64("Echo: hello UTF-8 ✓\n"),
        stderr: null,
        compile_output: null,
        time: "0.024",
        exit_code: 0,
        status: { id: 3, description: "Accepted" },
      });
    });

    const app = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: secretKey,
      judge0RapidApiHost: "judge0-ce.p.rapidapi.com",
      fetchImpl: mockFetch,
    });

    const res = await request(app)
      .post("/api/execute")
      .send({ language: "python", code: "print('hi')", stdin: "hello UTF-8 ✓" });

    expect(res.status).toBe(200);
    expect(capturedUrl).toBe("https://api.onlinecompiler.io/api/judge0/submissions?base64_encoded=true&wait=true");
    expect(capturedHeaders["X-Auth-Token"]).toBe(secretKey);
    expect(capturedHeaders["X-RapidAPI-Host"]).toBe("judge0-ce.p.rapidapi.com");
    expect(capturedHeaders["X-RapidAPI-Key"]).toBe(secretKey);
    expect(capturedBody.language_id).toBe(113);
    expect(capturedBody.source_code).toBe(b64("print('hi')"));
    expect(capturedBody.stdin).toBe(b64("hello UTF-8 ✓"));

    expect(res.body.data.stdout).toBe("Echo: hello UTF-8 ✓\n");
    expect(res.body.data.stderr).toBe("");
    expect(res.body.data.exitCode).toBe(0);
    expect(res.body.data.executionTimeMs).toBe(24);
    expect(res.body.data.compileSuccess).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain(secretKey);
  });

  it("normalizes compilation errors, runtime errors, TLE, and null outputs", async () => {
    const compileFailFetch: typeof fetch = vi.fn(async () =>
      jsonResponse({
        stdout: null,
        stderr: null,
        compile_output: b64("main.cpp:3:5: error: expected ';'"),
        status: { id: 6, description: "Compilation Error" },
      })
    );
    const compileApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "k",
      fetchImpl: compileFailFetch,
    });
    const compRes = await request(compileApp)
      .post("/api/execute")
      .send({ language: "cpp", code: "int main(){}" });
    expect(compRes.status).toBe(200);
    expect(compRes.body.data.compileSuccess).toBe(false);
    expect(compRes.body.data.compileError).toContain("expected ';'");
    expect(compRes.body.data.stdout).toBe("");

    const runtimeErrFetch: typeof fetch = vi.fn(async () =>
      jsonResponse({
        stdout: null,
        stderr: b64("ZeroDivisionError: division by zero"),
        compile_output: null,
        exit_code: 1,
        status: { id: 11, description: "Runtime Error (NZEC)" },
      })
    );
    const rtApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "k",
      fetchImpl: runtimeErrFetch,
    });
    const rtRes = await request(rtApp)
      .post("/api/execute")
      .send({ language: "python", code: "1/0" });
    expect(rtRes.status).toBe(200);
    expect(rtRes.body.data.compileSuccess).toBe(true);
    expect(rtRes.body.data.exitCode).toBe(1);
    expect(rtRes.body.data.stderr).toContain("ZeroDivisionError");

    const tleFetch: typeof fetch = vi.fn(async () =>
      jsonResponse({
        stdout: null,
        stderr: null,
        compile_output: null,
        status: { id: 5, description: "Time Limit Exceeded" },
      })
    );
    const tleApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "k",
      fetchImpl: tleFetch,
    });
    const tleRes = await request(tleApp)
      .post("/api/execute")
      .send({ language: "python", code: "while True: pass" });
    expect(tleRes.status).toBe(200);
    expect(tleRes.body.data.timedOut).toBe(true);
  });

  it("polls GET /submissions/:token when initial response is queued/processing", async () => {
    let calls = 0;
    const pollFetch: typeof fetch = vi.fn(async (input) => {
      calls += 1;
      if (calls === 1) {
        expect(String(input)).toContain("/submissions?base64_encoded=true&wait=true");
        return jsonResponse({ token: "tok-123", status: { id: 1, description: "In Queue" } });
      }
      expect(String(input)).toContain("/submissions/tok-123?base64_encoded=true");
      return jsonResponse({
        token: "tok-123",
        stdout: b64("polled-ok\n"),
        stderr: null,
        compile_output: null,
        exit_code: 0,
        status: { id: 3, description: "Accepted" },
      });
    });

    const app = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "k",
      fetchImpl: pollFetch,
    });
    const res = await request(app)
      .post("/api/execute")
      .send({ language: "go", code: "package main\nfunc main(){}" });
    expect(res.status).toBe(200);
    expect(calls).toBe(2);
    expect(res.body.data.stdout).toBe("polled-ok\n");
  });

  it("handles 401/403 credentials, 429 rate limits, network errors, timeouts, oversized payloads, and unknown languages", async () => {
    const authFailApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "bad-key",
      fetchImpl: vi.fn(async () => jsonResponse({}, 401)),
    });
    const authRes = await request(authFailApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)" });
    expect(authRes.status).toBe(502);
    expect(authRes.body.error.code).toBe("PROVIDER_AUTH_FAILED");
    expect(JSON.stringify(authRes.body)).not.toContain("bad-key");

    const rateApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "k",
      fetchImpl: vi.fn(async () => jsonResponse({}, 429)),
    });
    const rateRes = await request(rateApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)" });
    expect(rateRes.status).toBe(429);
    expect(rateRes.body.error.code).toBe("PROVIDER_RATE_LIMITED");

    const netApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "k",
      fetchImpl: vi.fn(async () => {
        throw new Error("ECONNREFUSED");
      }),
    });
    const netRes = await request(netApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)" });
    expect(netRes.status).toBe(502);
    expect(netRes.body.error.code).toBe("PROVIDER_UNAVAILABLE");

    const timeoutErr = new Error("Aborted");
    timeoutErr.name = "AbortError";
    const toApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "k",
      fetchImpl: vi.fn(async () => {
        throw timeoutErr;
      }),
    });
    const toRes = await request(toApp)
      .post("/api/execute")
      .send({ language: "python", code: "print(1)" });
    expect(toRes.status).toBe(504);
    expect(toRes.body.error.code).toBe("PROVIDER_TIMEOUT");

    const smallApp = createApp({
      executionProvider: "judge0-api",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "k",
      maxCodeBytes: 16,
      maxStdinBytes: 8,
    });
    const bigRes = await request(smallApp)
      .post("/api/execute")
      .send({ language: "python", code: "x".repeat(32) });
    expect(bigRes.status).toBe(413);
    expect(bigRes.body.error.code).toBe("INPUT_TOO_LARGE");

    const unkRes = await request(smallApp)
      .post("/api/execute")
      .send({ language: "brainfuck", code: "+++" });
    expect(unkRes.status).toBe(400);
    expect(unkRes.body.error.code).toBe("UNSUPPORTED_LANGUAGE");
  });

  it("auto mode selects valid Judge0 when configured, or stays disabled if neither Judge0 nor Docker is ready", async () => {
    const autoReady = createApp({
      executionProvider: "auto",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "valid-key",
    });
    const readyRes = await request(autoReady).get("/api/languages");
    expect(readyRes.body.data.provider).toBe("judge0-api");
    expect(readyRes.body.data.executionEnabled).toBe(true);

    const autoDisabled = createApp({
      executionProvider: "auto",
      judge0ApiUrl: "https://api.onlinecompiler.io/api/judge0",
      judge0ApiKey: "",
      dockerExecutionApproved: false,
    });
    const disRes = await request(autoDisabled).get("/api/languages");
    expect(disRes.body.data.provider).toBe("disabled");
    expect(disRes.body.data.executionEnabled).toBe(false);
  });
});
