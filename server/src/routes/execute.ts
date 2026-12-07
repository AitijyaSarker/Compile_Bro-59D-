import { Router } from "express";
import { ExecutionJobManager } from "../../../runner/jobManager.js";
import { createExecutionProvider } from "../../../runner/sandbox/providerFactory.js";
import { isRunnerError } from "../../../runner/sandbox/types.js";
import type { ServerConfig } from "../config.js";

export function createExecuteRouter(config: ServerConfig): Router {
  const router = Router();

  const sandbox =
    config.sandboxExecutor ??
    createExecutionProvider({
      provider: config.executionProvider,
      judge0ApiUrl: config.judge0ApiUrl,
      judge0ApiKey: config.judge0ApiKey,
      judge0RapidApiHost: config.judge0RapidApiHost,
      executionTimeoutMs: config.executionTimeoutMs,
      dockerImage: config.dockerSandboxImage,
      dockerExecutionApproved: config.dockerExecutionApproved,
      fetchImpl: config.fetchImpl,
    });

  const jobManager = new ExecutionJobManager({
    sandbox,
    maxCodeBytes: config.maxCodeBytes,
    maxStdinBytes: config.maxStdinBytes,
    maxOutputBytes: Math.min(config.maxOutputBytes, 128 * 1024),
    maxConcurrentJobs: config.maxConcurrentJobs,
  });

  router.get("/languages", async (_req, res) => {
    try {
      const catalog = await jobManager.getLanguageCatalog();
      res.json({
        ok: true,
        data: {
          provider: catalog.sandbox.provider ?? catalog.sandbox.mode,
          enabled: catalog.sandbox.enabled ?? catalog.sandbox.executionEnabled,
          sandboxMode: catalog.sandbox.mode,
          executionEnabled: catalog.sandbox.executionEnabled,
          sandboxReason: catalog.sandbox.reason,
          languages: catalog.languages,
        },
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to load language registry.",
        },
      });
    }
  });

  router.post("/execute", async (req, res) => {
    const body = req.body as unknown;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      res.status(400).json({
        ok: false,
        error: {
          code: "INVALID_REQUEST",
          message: "Request body must be a JSON object with 'language' and 'code'.",
        },
      });
      return;
    }

    const { language, code, stdin } = body as {
      language?: unknown;
      code?: unknown;
      stdin?: unknown;
    };

    if (typeof language !== "string" || language.trim() === "") {
      res.status(400).json({
        ok: false,
        error: {
          code: "INVALID_LANGUAGE",
          message: "Field 'language' is required and must be a non-empty string.",
        },
      });
      return;
    }

    if (typeof code !== "string") {
      res.status(400).json({
        ok: false,
        error: {
          code: "INVALID_CODE",
          message: "Field 'code' is required and must be a string.",
        },
      });
      return;
    }

    if (stdin !== undefined && typeof stdin !== "string") {
      res.status(400).json({
        ok: false,
        error: {
          code: "INVALID_STDIN",
          message: "Field 'stdin', when provided, must be a string.",
        },
      });
      return;
    }

    try {
      const result = await jobManager.submit({
        language: language.trim().toLowerCase(),
        code,
        stdin,
      });
      res.json({ ok: true, data: result });
    } catch (err) {
      if (isRunnerError(err)) {
        res.status(err.statusCode).json({
          ok: false,
          error: {
            code: err.code,
            message: err.message,
          },
        });
        return;
      }

      res.status(500).json({
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected error occurred while processing the execution request.",
        },
      });
    }
  });

  return router;
}
