import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  CustomCompileResult,
  LanguageCatalogResponse,
  MultiLangExecuteResult,
} from "../types/compiler";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export async function checkBackendHealth(): Promise<{
  ok: boolean;
  compilerAvailable: boolean;
}> {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return (await res.json()) as { ok: boolean; compilerAvailable: boolean };
}

export async function compileCustomCode(
  source: string,
  signal?: AbortSignal
): Promise<CustomCompileResult> {
  const res = await fetch(`${API_BASE}/api/compiler/custom/compile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source }),
    signal,
  });

  const payload = (await res.json().catch(() => null)) as
    | ApiSuccessResponse<CustomCompileResult>
    | ApiErrorResponse
    | null;

  if (!res.ok || !payload) {
    const msg =
      payload && "error" in payload
        ? payload.error.message
        : `Server returned HTTP ${res.status}`;
    throw new Error(msg);
  }

  if (!payload.ok) {
    throw new Error(payload.error.message);
  }

  return payload.data;
}

export async function fetchLanguageCatalog(): Promise<LanguageCatalogResponse> {
  const res = await fetch(`${API_BASE}/api/languages`);
  const payload = (await res.json().catch(() => null)) as
    | ApiSuccessResponse<LanguageCatalogResponse>
    | ApiErrorResponse
    | null;

  if (!res.ok || !payload) {
    const msg =
      payload && "error" in payload
        ? payload.error.message
        : `Server returned HTTP ${res.status}`;
    throw new Error(msg);
  }

  if (!payload.ok) {
    throw new Error(payload.error.message);
  }

  return payload.data;
}

export async function executeMultiLangCode(params: {
  language: string;
  code: string;
  stdin: string;
}): Promise<MultiLangExecuteResult> {
  const res = await fetch(`${API_BASE}/api/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const payload = (await res.json().catch(() => null)) as
    | ApiSuccessResponse<MultiLangExecuteResult>
    | ApiErrorResponse
    | null;

  if (!res.ok || !payload) {
    const msg =
      payload && "error" in payload
        ? payload.error.message
        : `Server returned HTTP ${res.status}`;
    throw new Error(msg);
  }

  if (!payload.ok) {
    throw new Error(payload.error.message);
  }

  return payload.data;
}
