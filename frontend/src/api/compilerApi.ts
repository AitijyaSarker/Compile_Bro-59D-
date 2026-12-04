import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  CustomCompileResult,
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

export async function compileCustomCode(source: string): Promise<CustomCompileResult> {
  const res = await fetch(`${API_BASE}/api/compiler/custom/compile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source }),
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
