# CompileBRO Backend API & Integration Guide (Phase 3)

## Overview

The CompileBRO backend (`server/`) is a Node.js + Express + TypeScript service that exposes the Phase 2 Flex/Bison custom compiler (`build/compilebro_cc.exe`) to Compiler Studio (Mode A).

---

## Environment Variables (`server/.env`)

See `server/.env.example`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `4000` | HTTP port for the Express server |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `COMPILER_BIN` | `../build/compilebro_cc.exe` | Path to the compiled C/Flex/Bison executable |
| `MAX_SOURCE_BYTES` | `65536` | Maximum source code payload size in bytes (64 KB) |
| `COMPILE_TIMEOUT_MS` | `5000` | Maximum compilation duration before killing the child process |
| `MAX_OUTPUT_BYTES` | `524288` | Maximum captured stdout/stderr buffer size (512 KB) |

---

## Endpoints

### 1. `GET /api/health`

Checks whether the backend is running and whether the custom compiler binary exists.

**Response (`200 OK`):**
```json
{
  "ok": true,
  "status": "healthy",
  "compilerAvailable": true
}
```

### 2. `POST /api/compiler/custom/compile`

Compiles mini-language source code using the real Flex/Bison compiler.

**Request Body:**
```json
{
  "source": "int a;\nint b;\na = 5;\nb = a * 2;\nprint b;"
}
```

**Success / Compilation Diagnostic Response (`200 OK`):**
```json
{
  "ok": true,
  "data": {
    "success": true,
    "status": "success",
    "failedStage": null,
    "executionTimeMs": 14.2,
    "stages": {
      "lexer": { "passed": true, "tokens": [...], "errors": [] },
      "parser": { "passed": true, "valid": true, "errors": [] },
      "ast": { "available": true, "tree": { "kind": "Program", ... } },
      "symbolTable": { "available": true, "entries": [...] },
      "semantic": { "passed": true, "diagnostics": [] },
      "tac": {
        "available": true,
        "instructions": ["a@0 = 5", "t1 = a@0 * 2", "b@1 = t1", "print b@1"]
      }
    },
    "diagnostics": []
  }
}
```

**Error Responses:**
- `400 Bad Request` (`INVALID_REQUEST`, `INVALID_SOURCE`, `INVALID_JSON`)
- `413 Payload Too Large` (`INPUT_TOO_LARGE`)
- `500 Internal Server Error` (`COMPILER_UNAVAILABLE`, `INTERNAL_ERROR`)
- `502 Bad Gateway` (`COMPILER_PROCESS_FAILED`, `INVALID_COMPILER_OUTPUT`, `OUTPUT_LIMIT_EXCEEDED`)
- `504 Gateway Timeout` (`COMPILE_TIMEOUT`)

---

## Safe Process Execution & Security Limitations

- The backend invokes `compilebro_cc.exe` using `child_process.spawn(..., { shell: false })` with fixed arguments `["--json", inputPath]`. User input is never interpolated into a shell command.
- Each request writes source text to an isolated `os.tmpdir()/compilebro-cc-*` directory (`fs.mkdtemp`), which is deleted in a `finally` block after completion or failure.
- Child processes receive a minimal environment (`PATH`, `SystemRoot` only) and are terminated on timeout (`COMPILE_TIMEOUT_MS`) or output overflow (`MAX_OUTPUT_BYTES`).
- **Limitation:** This phase runs the local C compiler binary as a standard OS subprocess without Docker/AppContainer OS-level sandboxing. Do not treat local Windows subprocess execution as production-grade multi-tenant isolation.

---

## Phase 4 Safe Foundation Endpoints (Multi-Language Mode B)

### 3. `GET /api/languages`

Returns the centralized language registry and current sandbox execution status. Language support (`supported`) is explicitly separated from live execution availability (`executionAvailable`).

**Response (`200 OK` when sandbox is disabled):**
```json
{
  "ok": true,
  "data": {
    "sandboxMode": "disabled",
    "executionEnabled": false,
    "sandboxReason": "Code execution is disabled because no verified Docker container sandbox is active on this host.",
    "languages": [
      {
        "id": "c",
        "name": "C",
        "status": "supported",
        "supported": true,
        "executionAvailable": false,
        "requiresCompilation": true,
        "actionLabel": "Compile & Run",
        "monacoLanguage": "c"
      },
      {
        "id": "rust",
        "name": "Rust",
        "status": "coming_soon",
        "supported": false,
        "executionAvailable": false,
        "requiresCompilation": true,
        "actionLabel": "Unavailable",
        "monacoLanguage": "rust"
      }
    ]
  }
}
```

### 4. `POST /api/execute`

Validates and routes multi-language execution requests through `ExecutionJobManager` (`runner/jobManager.ts`) to a pluggable `SandboxExecutor`.

**Request Body:**
```json
{
  "language": "python",
  "code": "print('hello')",
  "stdin": ""
}
```

**Fail-Closed Behavior (`503 Service Unavailable`):**
When no verified Docker container sandbox is active (`SANDBOX_MODE=disabled` or Docker unapproved/unavailable), arbitrary host subprocess fallback is **never** used. The endpoint returns:
```json
{
  "ok": false,
  "error": {
    "code": "SANDBOX_UNAVAILABLE",
    "message": "Code execution is disabled because no verified Docker container sandbox is active on this host."
  }
}
```

**Additional Error Responses:**
- `400 Bad Request` (`INVALID_REQUEST`, `INVALID_LANGUAGE`, `INVALID_CODE`, `INVALID_STDIN`, `LANGUAGE_COMING_SOON`, `UNSUPPORTED_LANGUAGE`)
- `413 Payload Too Large` (`INPUT_TOO_LARGE`)
- `429 Too Many Requests` (`QUEUE_FULL`)
- `503 Service Unavailable` (`SANDBOX_UNAVAILABLE`)
