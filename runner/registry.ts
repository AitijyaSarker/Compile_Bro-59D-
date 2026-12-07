import { cAdapter } from "./adapters/c.js";
import { cppAdapter } from "./adapters/cpp.js";
import { javaAdapter } from "./adapters/java.js";
import { javascriptAdapter } from "./adapters/javascript.js";
import { pythonAdapter } from "./adapters/python.js";
import type {
  ComingSoonLanguageId,
  LanguageAdapter,
  LanguageDescriptor,
  SupportedLanguageId,
} from "./adapters/types.js";
import { JUDGE0_LANGUAGE_MAP } from "./sandbox/judge0LanguageMap.js";
import type { SandboxStatus } from "./sandbox/types.js";

const SUPPORTED_ADAPTER_LIST: LanguageAdapter[] = [
  cAdapter,
  cppAdapter,
  pythonAdapter,
  javaAdapter,
  javascriptAdapter,
];

const ADAPTER_MAP = new Map<string, LanguageAdapter>(
  SUPPORTED_ADAPTER_LIST.map((adapter) => [adapter.id, adapter])
);

interface ComingSoonMeta {
  id: ComingSoonLanguageId;
  name: string;
  requiresCompilation: boolean;
  monacoLanguage: string;
}

const COMING_SOON_LANGUAGES: ComingSoonMeta[] = [
  { id: "php", name: "PHP", requiresCompilation: false, monacoLanguage: "php" },
  { id: "csharp", name: "C#", requiresCompilation: true, monacoLanguage: "csharp" },
  { id: "go", name: "Go", requiresCompilation: true, monacoLanguage: "go" },
  { id: "rust", name: "Rust", requiresCompilation: true, monacoLanguage: "rust" },
  { id: "ruby", name: "Ruby", requiresCompilation: false, monacoLanguage: "ruby" },
  { id: "kotlin", name: "Kotlin", requiresCompilation: true, monacoLanguage: "kotlin" },
  { id: "typescript", name: "TypeScript", requiresCompilation: true, monacoLanguage: "typescript" },
  { id: "swift", name: "Swift", requiresCompilation: true, monacoLanguage: "swift" },
];

const COMING_SOON_MAP = new Map<string, ComingSoonMeta>(
  COMING_SOON_LANGUAGES.map((lang) => [lang.id, lang])
);

export function getSupportedAdapter(languageId: string): LanguageAdapter | undefined {
  return ADAPTER_MAP.get(languageId);
}

export function isComingSoonLanguage(languageId: string): boolean {
  return COMING_SOON_MAP.has(languageId);
}

export function getSupportedLanguageIds(): SupportedLanguageId[] {
  return SUPPORTED_ADAPTER_LIST.map((a) => a.id);
}

export function listLanguages(sandboxStatus: SandboxStatus): LanguageDescriptor[] {
  if (sandboxStatus.mode === "judge0-api" && sandboxStatus.executionEnabled) {
    return Object.entries(JUDGE0_LANGUAGE_MAP).map(([id, entry]) => ({
      id: id as LanguageDescriptor["id"],
      name: entry.name,
      status: "supported",
      supported: true,
      executionAvailable: true,
      requiresCompilation: entry.requiresCompilation,
      actionLabel: entry.actionLabel,
      monacoLanguage: entry.monacoLanguage,
      versionHint: entry.versionHint,
      starterCode: entry.starterCode,
    }));
  }

  const supportedDescriptors: LanguageDescriptor[] = SUPPORTED_ADAPTER_LIST.map((adapter) => ({
    id: adapter.id,
    name: adapter.name,
    status: "supported",
    supported: true,
    executionAvailable: sandboxStatus.executionEnabled,
    requiresCompilation: adapter.requiresCompilation,
    actionLabel: adapter.actionLabel,
    monacoLanguage: adapter.monacoLanguage,
    versionHint: adapter.versionHint,
    starterCode: adapter.starterCode,
    unavailableReason: sandboxStatus.executionEnabled ? undefined : sandboxStatus.reason,
  }));

  const futureDescriptors: LanguageDescriptor[] = COMING_SOON_LANGUAGES.map((lang) => ({
    id: lang.id,
    name: lang.name,
    status: "coming_soon",
    supported: false,
    executionAvailable: false,
    requiresCompilation: lang.requiresCompilation,
    actionLabel: "Unavailable",
    monacoLanguage: lang.monacoLanguage,
    unavailableReason: "Language support planned for a future release.",
  }));

  return [...supportedDescriptors, ...futureDescriptors];
}
