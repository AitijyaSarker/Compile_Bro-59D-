export type FailedStage = "lexical" | "syntax" | "semantic" | null;

export interface TokenItem {
  line: number;
  type: string;
  lexeme: string;
}

export interface RawLexicalError {
  line: number;
  kind: string;
  message: string;
}

export interface RawSyntaxError {
  line: number;
  message: string;
}

export interface RawSemanticDiagnostic {
  line: number;
  kind: string;
  message: string;
}

export interface ASTNodeData {
  kind: string;
  line: number;
  type: string;
  name?: string;
  symbolId?: number;
  op?: string;
  declType?: string;
  value?: number | boolean;
  statements?: ASTNodeData[];
  cond?: ASTNodeData;
  then?: ASTNodeData;
  else?: ASTNodeData;
  body?: ASTNodeData;
  left?: ASTNodeData;
  right?: ASTNodeData;
  expr?: ASTNodeData;
}

export interface SymbolTableEntry {
  name: string;
  type: string;
  scope: number;
  scopeDepth: number;
  scopeName: string;
  lineDeclared: number;
}

export interface UnifiedDiagnostic {
  stage: "lexical" | "syntax" | "semantic";
  line: number;
  kind: string;
  message: string;
}

export interface CustomCompileResult {
  success: boolean;
  status: "success" | "error";
  failedStage: FailedStage;
  executionTimeMs: number;
  stages: {
    lexer: {
      passed: boolean;
      tokens: TokenItem[];
      errors: RawLexicalError[];
    };
    parser: {
      passed: boolean;
      valid: boolean;
      errors: RawSyntaxError[];
    };
    ast: {
      available: boolean;
      tree: ASTNodeData | null;
    };
    symbolTable: {
      available: boolean;
      entries: SymbolTableEntry[];
    };
    semantic: {
      passed: boolean;
      diagnostics: RawSemanticDiagnostic[];
    };
    tac: {
      available: boolean;
      instructions: string[];
    };
  };
  diagnostics: UnifiedDiagnostic[];
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
}

export interface ApiErrorResponse {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

export type SandboxMode = "disabled" | "docker" | "judge0-api";

export interface LanguageDescriptor {
  id: string;
  name: string;
  status: "supported" | "coming_soon";
  supported: boolean;
  executionAvailable: boolean;
  requiresCompilation: boolean;
  actionLabel: "Compile & Run" | "Run" | "Unavailable";
  monacoLanguage: string;
  versionHint?: string;
  starterCode?: string;
  unavailableReason?: string;
}

export interface LanguageCatalogResponse {
  provider?: SandboxMode;
  enabled?: boolean;
  sandboxMode: SandboxMode;
  executionEnabled: boolean;
  sandboxReason: string;
  languages: LanguageDescriptor[];
}

export interface MultiLangExecuteResult {
  language: string;
  sandboxMode: SandboxMode;
  requiresCompilation: boolean;
  compileSuccess: boolean;
  compileError: string;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  executionTimeMs: number;
  timedOut: boolean;
  truncated: boolean;
}
