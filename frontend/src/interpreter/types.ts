export const MAX_EXECUTION_STEPS = 500;

export interface WatchVariable {
  readonly symbolId: number;
  readonly name: string;
  readonly type: string;
  readonly value: number | boolean | null;
  readonly initialized: boolean;
  readonly scopeDepth: number;
  readonly inScope: boolean;
}

export interface ExprEvalStep {
  readonly expr: string;
  readonly value: number | boolean;
}

export type BranchDecision =
  | "then"
  | "else"
  | "skipped"
  | "loop-enter"
  | "loop-exit"
  | null;

export interface ExecutionStep {
  readonly stepNumber: number;
  readonly line: number;
  readonly statementKind: string;
  readonly description: string;
  readonly variables: readonly WatchVariable[];
  readonly evaluatedExpr: string | null;
  readonly exprSteps: readonly ExprEvalStep[];
  readonly branchTaken: BranchDecision;
  readonly outputSoFar: readonly string[];
}

export type ExecutionHaltedReason = "completed" | "step_limit" | "runtime_error";

export interface ExecutionTrace {
  readonly steps: readonly ExecutionStep[];
  readonly finalOutput: readonly string[];
  readonly haltedReason: ExecutionHaltedReason;
  readonly errorMessage: string | null;
}
