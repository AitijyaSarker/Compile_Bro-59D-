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

export interface RawCompilerOutput {
  success: boolean;
  failedStage: FailedStage;
  tokens: TokenItem[];
  lexicalErrors: RawLexicalError[];
  parserStatus: {
    valid: boolean;
    errors: RawSyntaxError[];
  };
  ast: ASTNodeData | null;
  symbolTable: SymbolTableEntry[];
  semanticDiagnostics: RawSemanticDiagnostic[];
  tac: string[];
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
