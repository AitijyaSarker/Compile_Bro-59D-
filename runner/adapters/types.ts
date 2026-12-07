export type SupportedLanguageId = "c" | "cpp" | "python" | "java" | "javascript";

export type ComingSoonLanguageId =
  | "php"
  | "csharp"
  | "go"
  | "rust"
  | "ruby"
  | "kotlin"
  | "typescript"
  | "swift";

export type LanguageId = SupportedLanguageId | ComingSoonLanguageId;

export type LanguageStatus = "supported" | "coming_soon";

export interface ExecutionCommandSpec {
  entryFile: string;
  compileCmd?: string[];
  runCmd: string[];
  compileTimeoutMs?: number;
  runTimeoutMs: number;
}

export interface LanguageAdapter {
  id: SupportedLanguageId;
  name: string;
  versionHint: string;
  monacoLanguage: string;
  requiresCompilation: boolean;
  actionLabel: "Compile & Run" | "Run";
  starterCode: string;
  buildSpec(): ExecutionCommandSpec;
}

export interface LanguageDescriptor {
  id: LanguageId;
  name: string;
  status: LanguageStatus;
  supported: boolean;
  executionAvailable: boolean;
  requiresCompilation: boolean;
  actionLabel: "Compile & Run" | "Run" | "Unavailable";
  monacoLanguage: string;
  versionHint?: string;
  starterCode?: string;
  unavailableReason?: string;
}
