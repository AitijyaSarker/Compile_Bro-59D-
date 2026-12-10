import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { loadConfig, type ServerConfig } from "./config.js";
import { createCompilerRouter } from "./routes/compiler.js";
import { createExecuteRouter } from "./routes/execute.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIST_DIR = path.resolve(__dirname, "..", "..", "frontend", "dist");

export function createApp(overrides: Partial<ServerConfig> = {}) {
  const config = loadConfig(overrides);
  const app = express();

  app.disable("x-powered-by");
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: "128kb" }));

  /* Handle malformed JSON payloads cleanly */
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && "status" in err && (err as { status: number }).status === 400) {
      res.status(400).json({
        ok: false,
        error: {
          code: "INVALID_JSON",
          message: "Malformed JSON in request body.",
        },
      });
      return;
    }
    if (
      err &&
      typeof err === "object" &&
      "type" in err &&
      (err as { type?: string }).type === "entity.too.large"
    ) {
      res.status(413).json({
        ok: false,
        error: {
          code: "INPUT_TOO_LARGE",
          message: "Request payload exceeds the allowed size limit.",
        },
      });
      return;
    }
    next(err);
  });

  app.use("/api", createCompilerRouter(config));
  app.use("/api", createExecuteRouter(config));

  app.use("/api", (_req, res) => {
    res.status(404).json({
      ok: false,
      error: {
        code: "NOT_FOUND",
        message: "Requested API endpoint does not exist.",
      },
    });
  });

  const indexHtmlPath = path.join(FRONTEND_DIST_DIR, "index.html");
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.get("*", (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({
        ok: false,
        error: {
          code: "NOT_FOUND",
          message: "Requested API endpoint does not exist.",
        },
      });
    });
  }

  return app;
}
