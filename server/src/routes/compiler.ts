import { Router } from "express";
import fs from "node:fs";
import type { ServerConfig } from "../config.js";
import {
  compileCustomSource,
  CompilerProcessError,
} from "../services/customCompiler.js";

export function createCompilerRouter(config: ServerConfig): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    const compilerAvailable = fs.existsSync(config.compilerBin);
    res.json({
      ok: true,
      status: compilerAvailable ? "healthy" : "degraded",
      compilerAvailable,
    });
  });

  router.post("/compiler/custom/compile", async (req, res) => {
    const body = req.body as unknown;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      res.status(400).json({
        ok: false,
        error: {
          code: "INVALID_REQUEST",
          message: "Request body must be a JSON object containing a 'source' string.",
        },
      });
      return;
    }

    const { source } = body as { source?: unknown };
    if (typeof source !== "string") {
      res.status(400).json({
        ok: false,
        error: {
          code: "INVALID_SOURCE",
          message: "Field 'source' is required and must be a string.",
        },
      });
      return;
    }

    const byteLength = Buffer.byteLength(source, "utf8");
    if (byteLength > config.maxSourceBytes) {
      res.status(413).json({
        ok: false,
        error: {
          code: "INPUT_TOO_LARGE",
          message: `Source code exceeds the ${config.maxSourceBytes} byte limit.`,
        },
      });
      return;
    }

    try {
      const result = await compileCustomSource(source, config);
      res.json({ ok: true, data: result });
    } catch (err) {
      if (err instanceof CompilerProcessError) {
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
          message: "An unexpected error occurred during compilation.",
        },
      });
    }
  });

  return router;
}
