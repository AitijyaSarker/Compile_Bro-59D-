import type { ASTNodeData, SymbolTableEntry } from "../types/compiler";
import {
  MAX_EXECUTION_STEPS,
  type BranchDecision,
  type ExecutionHaltedReason,
  type ExecutionStep,
  type ExecutionTrace,
  type ExprEvalStep,
  type WatchVariable,
} from "./types";

export { MAX_EXECUTION_STEPS };

class InterpreterRuntimeError extends Error {
  readonly line: number;
  constructor(line: number, message: string) {
    super(message);
    this.line = line;
    this.name = "InterpreterRuntimeError";
  }
}

class StepLimitError extends Error {
  readonly line: number;
  constructor(line: number) {
    super(
      `Execution stopped after reaching the ${MAX_EXECUTION_STEPS}-step safety limit (possible infinite loop).`
    );
    this.line = line;
    this.name = "StepLimitError";
  }
}

interface RuntimeSlot {
  symbolId: number;
  name: string;
  type: string;
  value: number | boolean | null;
  initialized: boolean;
  scopeDepth: number;
  inScope: boolean;
}

function formatVal(v: number | boolean): string {
  if (typeof v === "boolean") return v ? "true" : "false";
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(6)));
}

function formatExprSource(node: ASTNodeData): string {
  switch (node.kind) {
    case "IntLiteral":
    case "FloatLiteral":
    case "BoolLiteral":
      return String(node.value);
    case "Ident":
      return node.name ?? "?";
    case "UnaryOp":
      return `${node.op}${node.expr ? formatExprSource(node.expr) : "?"}`;
    case "BinaryOp":
      return `${node.left ? formatExprSource(node.left) : "?"} ${node.op} ${
        node.right ? formatExprSource(node.right) : "?"
      }`;
    default:
      return node.kind;
  }
}

export function simulateAstExecution(
  ast: ASTNodeData,
  symbolTable: readonly SymbolTableEntry[] = [],
  maxSteps: number = MAX_EXECUTION_STEPS
): ExecutionTrace {
  const slots = new Map<number, RuntimeSlot>();
  const scopeStack: Array<Map<string, number>> = [new Map()];
  let fallbackSymbolCounter = 10000;
  let scopeDepth = 0;

  const output: string[] = [];
  const steps: ExecutionStep[] = [];

  /* Lookup helper: prefer compiler-resolved symbolId, fall back to scope stack */
  function resolveSymbolId(node: ASTNodeData): number | undefined {
    if (typeof node.symbolId === "number" && slots.has(node.symbolId)) {
      return node.symbolId;
    }
    if (node.name) {
      for (let i = scopeStack.length - 1; i >= 0; i--) {
        const found = scopeStack[i].get(node.name);
        if (found !== undefined) return found;
      }
    }
    return undefined;
  }

  function snapshotVariables(): readonly WatchVariable[] {
    return Object.freeze(
      Array.from(slots.values())
        .sort((a, b) => a.symbolId - b.symbolId)
        .map((s) =>
          Object.freeze({
            symbolId: s.symbolId,
            name: s.name,
            type: s.type,
            value: s.value,
            initialized: s.initialized,
            scopeDepth: s.scopeDepth,
            inScope: s.inScope,
          })
        )
    );
  }

  function recordStep(params: {
    line: number;
    statementKind: string;
    description: string;
    evaluatedExpr?: string | null;
    exprSteps?: readonly ExprEvalStep[];
    branchTaken?: BranchDecision;
  }): void {
    if (steps.length >= maxSteps) {
      throw new StepLimitError(params.line);
    }
    steps.push(
      Object.freeze({
        stepNumber: steps.length,
        line: params.line,
        statementKind: params.statementKind,
        description: params.description,
        variables: snapshotVariables(),
        evaluatedExpr: params.evaluatedExpr ?? null,
        exprSteps: params.exprSteps
          ? Object.freeze(params.exprSteps.map((e) => Object.freeze({ ...e })))
          : Object.freeze([]),
        branchTaken: params.branchTaken ?? null,
        outputSoFar: Object.freeze([...output]),
      })
    );
  }

  function evalExpr(
    node: ASTNodeData,
    evalSteps: ExprEvalStep[]
  ): number | boolean {
    switch (node.kind) {
      case "IntLiteral":
      case "FloatLiteral":
      case "BoolLiteral":
        return node.value as number | boolean;

      case "Ident": {
        const symId = resolveSymbolId(node);
        const slot = symId !== undefined ? slots.get(symId) : undefined;
        if (!slot) {
          throw new InterpreterRuntimeError(
            node.line,
            `Runtime error at line ${node.line}: variable '${node.name}' is not in scope.`
          );
        }
        if (!slot.initialized || slot.value === null) {
          throw new InterpreterRuntimeError(
            node.line,
            `Runtime error at line ${node.line}: variable '${slot.name}' (symbol #${slot.symbolId}) used before initialization.`
          );
        }
        evalSteps.push({
          expr: `${slot.name} (#${slot.symbolId})`,
          value: slot.value,
        });
        return slot.value;
      }

      case "UnaryOp": {
        const inner = evalExpr(node.expr!, evalSteps);
        let res: number | boolean;
        if (node.op === "!") {
          res = !Boolean(inner);
        } else {
          res = -Number(inner);
        }
        evalSteps.push({
          expr: `${node.op}${formatVal(inner)}`,
          value: res,
        });
        return res;
      }

      case "BinaryOp": {
        const lv = evalExpr(node.left!, evalSteps);
        const rv = evalExpr(node.right!, evalSteps);
        const op = node.op ?? "";
        let res: number | boolean;

        switch (op) {
          case "+":
            res = Number(lv) + Number(rv);
            break;
          case "-":
            res = Number(lv) - Number(rv);
            break;
          case "*":
            res = Number(lv) * Number(rv);
            break;
          case "/":
            if (Number(rv) === 0) {
              throw new InterpreterRuntimeError(
                node.line,
                `Runtime error at line ${node.line}: division by zero.`
              );
            }
            res =
              node.type === "int"
                ? Math.trunc(Number(lv) / Number(rv))
                : Number(lv) / Number(rv);
            break;
          case "%":
            if (Number(rv) === 0) {
              throw new InterpreterRuntimeError(
                node.line,
                `Runtime error at line ${node.line}: modulo by zero.`
              );
            }
            res = Number(lv) % Number(rv);
            break;
          case "<":
            res = Number(lv) < Number(rv);
            break;
          case ">":
            res = Number(lv) > Number(rv);
            break;
          case "<=":
            res = Number(lv) <= Number(rv);
            break;
          case ">=":
            res = Number(lv) >= Number(rv);
            break;
          case "==":
            res = lv === rv;
            break;
          case "!=":
            res = lv !== rv;
            break;
          case "&&":
            res = Boolean(lv) && Boolean(rv);
            break;
          case "||":
            res = Boolean(lv) || Boolean(rv);
            break;
          default:
            throw new InterpreterRuntimeError(
              node.line,
              `Runtime error at line ${node.line}: unsupported operator '${op}'.`
            );
        }

        evalSteps.push({
          expr: `${formatVal(lv)} ${op} ${formatVal(rv)}`,
          value: res,
        });
        return res;
      }

      default:
        throw new InterpreterRuntimeError(
          node.line,
          `Runtime error at line ${node.line}: cannot evaluate AST node '${node.kind}'.`
        );
    }
  }

  function execBlock(node: ASTNodeData): void {
    scopeDepth++;
    const blockScope = new Map<string, number>();
    scopeStack.push(blockScope);
    try {
      for (const stmt of node.statements ?? []) {
        execStmt(stmt);
      }
    } finally {
      for (const symId of blockScope.values()) {
        const slot = slots.get(symId);
        if (slot) slot.inScope = false;
      }
      scopeStack.pop();
      scopeDepth--;
    }
  }

  function execStmt(node: ASTNodeData): void {
    switch (node.kind) {
      case "Program":
        for (const stmt of node.statements ?? []) {
          execStmt(stmt);
        }
        break;

      case "Block":
        execBlock(node);
        break;

      case "Decl": {
        const name = node.name ?? "var";
        const type = node.declType ?? node.type ?? "int";
        const symId =
          typeof node.symbolId === "number"
            ? node.symbolId
            : (symbolTable.find(
                (s) => s.name === name && s.lineDeclared === node.line
              )?.scope ?? fallbackSymbolCounter++);

        let initVal: number | boolean | null = null;
        let initialized = false;
        const exprSteps: ExprEvalStep[] = [];
        let evaluatedExpr: string | null = null;

        if (node.expr) {
          initVal = evalExpr(node.expr, exprSteps);
          initialized = true;
          evaluatedExpr = `${formatExprSource(node.expr)} = ${formatVal(initVal)}`;
        }

        slots.set(symId, {
          symbolId: symId,
          name,
          type,
          value: initVal,
          initialized,
          scopeDepth,
          inScope: true,
        });
        scopeStack[scopeStack.length - 1].set(name, symId);

        recordStep({
          line: node.line,
          statementKind: "Decl",
          description: initialized
            ? `Declared ${type} ${name} (#${symId}) = ${formatVal(initVal!)}.`
            : `Declared ${type} ${name} (#${symId}) [uninitialized].`,
          evaluatedExpr,
          exprSteps,
        });
        break;
      }

      case "Assign": {
        const symId = resolveSymbolId(node);
        const slot = symId !== undefined ? slots.get(symId) : undefined;
        if (!slot) {
          throw new InterpreterRuntimeError(
            node.line,
            `Runtime error at line ${node.line}: undeclared variable '${node.name}' in assignment.`
          );
        }
        const exprSteps: ExprEvalStep[] = [];
        const val = evalExpr(node.expr!, exprSteps);
        slot.value = val;
        slot.initialized = true;

        const exprSrc = formatExprSource(node.expr!);
        recordStep({
          line: node.line,
          statementKind: "Assign",
          description: `Assigned ${slot.name} (#${slot.symbolId}) = ${formatVal(val)}.`,
          evaluatedExpr: `${exprSrc} = ${formatVal(val)}`,
          exprSteps,
        });
        break;
      }

      case "Print": {
        const exprSteps: ExprEvalStep[] = [];
        const val = evalExpr(node.expr!, exprSteps);
        const formatted = formatVal(val);
        output.push(formatted);

        recordStep({
          line: node.line,
          statementKind: "Print",
          description: `Printed ${formatted}.`,
          evaluatedExpr: `${formatExprSource(node.expr!)} = ${formatted}`,
          exprSteps,
        });
        break;
      }

      case "If": {
        const exprSteps: ExprEvalStep[] = [];
        const condVal = Boolean(evalExpr(node.cond!, exprSteps));
        const branch: BranchDecision = condVal
          ? "then"
          : node.else
            ? "else"
            : "skipped";

        recordStep({
          line: node.line,
          statementKind: "If",
          description: `If condition (${formatExprSource(node.cond!)}) evaluated to ${condVal} -> ${
            branch === "then"
              ? "entering then branch"
              : branch === "else"
                ? "entering else branch"
                : "skipping if block"
          }.`,
          evaluatedExpr: `${formatExprSource(node.cond!)} = ${condVal}`,
          exprSteps,
          branchTaken: branch,
        });

        if (condVal && node.then) {
          if (node.then.kind === "Block") execBlock(node.then);
          else execStmt(node.then);
        } else if (!condVal && node.else) {
          if (node.else.kind === "Block") execBlock(node.else);
          else execStmt(node.else);
        }
        break;
      }

      case "While": {
        let iteration = 0;
        while (true) {
          const exprSteps: ExprEvalStep[] = [];
          const condVal = Boolean(evalExpr(node.cond!, exprSteps));
          iteration++;

          if (!condVal) {
            recordStep({
              line: node.line,
              statementKind: "While",
              description: `While condition (${formatExprSource(node.cond!)}) evaluated to false -> exiting loop.`,
              evaluatedExpr: `${formatExprSource(node.cond!)} = false`,
              exprSteps,
              branchTaken: "loop-exit",
            });
            break;
          }

          recordStep({
            line: node.line,
            statementKind: "While",
            description: `While condition (${formatExprSource(node.cond!)}) evaluated to true -> iteration ${iteration}.`,
            evaluatedExpr: `${formatExprSource(node.cond!)} = true`,
            exprSteps,
            branchTaken: "loop-enter",
          });

          if (node.body) {
            if (node.body.kind === "Block") execBlock(node.body);
            else execStmt(node.body);
          }
        }
        break;
      }
    }
  }

  let haltedReason: ExecutionHaltedReason = "completed";
  let errorMessage: string | null = null;

  try {
    execStmt(ast);
  } catch (err) {
    if (err instanceof StepLimitError) {
      haltedReason = "step_limit";
      errorMessage = err.message;
    } else if (err instanceof InterpreterRuntimeError) {
      haltedReason = "runtime_error";
      errorMessage = err.message;
    } else {
      haltedReason = "runtime_error";
      errorMessage = err instanceof Error ? err.message : "Unknown runtime error.";
    }
  }

  return Object.freeze({
    steps: Object.freeze([...steps]),
    finalOutput: Object.freeze([...output]),
    haltedReason,
    errorMessage,
  });
}
