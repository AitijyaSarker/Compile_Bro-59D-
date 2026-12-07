import { describe, expect, it } from "vitest";
import type { ASTNodeData } from "../../types/compiler";
import { MAX_EXECUTION_STEPS, simulateAstExecution } from "../astInterpreter";

describe("Deterministic Expression-Level AST Interpreter", () => {
  it("evaluates expressions step-by-step (a + b * 2) and records intermediate values", () => {
    const ast: ASTNodeData = {
      kind: "Program",
      line: 1,
      type: "void",
      statements: [
        { kind: "Decl", line: 1, type: "int", declType: "int", name: "a", symbolId: 0 },
        { kind: "Decl", line: 2, type: "int", declType: "int", name: "b", symbolId: 1 },
        { kind: "Decl", line: 3, type: "int", declType: "int", name: "c", symbolId: 2 },
        {
          kind: "Assign",
          line: 4,
          type: "int",
          name: "a",
          symbolId: 0,
          expr: { kind: "IntLiteral", line: 4, type: "int", value: 5 },
        },
        {
          kind: "Assign",
          line: 5,
          type: "int",
          name: "b",
          symbolId: 1,
          expr: { kind: "IntLiteral", line: 5, type: "int", value: 10 },
        },
        {
          kind: "Assign",
          line: 6,
          type: "int",
          name: "c",
          symbolId: 2,
          expr: {
            kind: "BinaryOp",
            line: 6,
            type: "int",
            op: "+",
            left: { kind: "Ident", line: 6, type: "int", name: "a", symbolId: 0 },
            right: {
              kind: "BinaryOp",
              line: 6,
              type: "int",
              op: "*",
              left: { kind: "Ident", line: 6, type: "int", name: "b", symbolId: 1 },
              right: { kind: "IntLiteral", line: 6, type: "int", value: 2 },
            },
          },
        },
        {
          kind: "Print",
          line: 7,
          type: "void",
          expr: { kind: "Ident", line: 7, type: "int", name: "c", symbolId: 2 },
        },
      ],
    };

    const trace = simulateAstExecution(ast);
    expect(trace.haltedReason).toBe("completed");
    expect(trace.finalOutput).toEqual(["25"]);

    const cAssignStep = trace.steps[5];
    expect(cAssignStep.evaluatedExpr).toBe("a + b * 2 = 25");
    expect(cAssignStep.exprSteps).toEqual([
      { expr: "a (#0)", value: 5 },
      { expr: "b (#1)", value: 10 },
      { expr: "10 * 2", value: 20 },
      { expr: "5 + 20", value: 25 },
    ]);
  });

  it("tracks nested scopes and shadowed variables independently using symbolId", () => {
    const ast: ASTNodeData = {
      kind: "Program",
      line: 1,
      type: "void",
      statements: [
        {
          kind: "Decl",
          line: 1,
          type: "int",
          declType: "int",
          name: "x",
          symbolId: 0,
          expr: { kind: "IntLiteral", line: 1, type: "int", value: 1 },
        },
        {
          kind: "Block",
          line: 2,
          type: "void",
          statements: [
            {
              kind: "Decl",
              line: 3,
              type: "int",
              declType: "int",
              name: "x",
              symbolId: 1,
              expr: { kind: "IntLiteral", line: 3, type: "int", value: 20 },
            },
            {
              kind: "Print",
              line: 4,
              type: "void",
              expr: { kind: "Ident", line: 4, type: "int", name: "x", symbolId: 1 },
            },
          ],
        },
        {
          kind: "Print",
          line: 6,
          type: "void",
          expr: { kind: "Ident", line: 6, type: "int", name: "x", symbolId: 0 },
        },
      ],
    };

    const trace = simulateAstExecution(ast);
    expect(trace.haltedReason).toBe("completed");
    expect(trace.finalOutput).toEqual(["20", "1"]);

    const finalStep = trace.steps[trace.steps.length - 1];
    expect(finalStep.variables).toEqual([
      {
        symbolId: 0,
        name: "x",
        type: "int",
        value: 1,
        initialized: true,
        scopeDepth: 0,
        inScope: true,
      },
      {
        symbolId: 1,
        name: "x",
        type: "int",
        value: 20,
        initialized: true,
        scopeDepth: 1,
        inScope: false,
      },
    ]);
  });

  it("handles if/else branches and while-loop iterations accurately", () => {
    const ast: ASTNodeData = {
      kind: "Program",
      line: 1,
      type: "void",
      statements: [
        {
          kind: "Decl",
          line: 1,
          type: "int",
          declType: "int",
          name: "x",
          symbolId: 0,
          expr: { kind: "IntLiteral", line: 1, type: "int", value: 3 },
        },
        {
          kind: "While",
          line: 2,
          type: "void",
          cond: {
            kind: "BinaryOp",
            line: 2,
            type: "bool",
            op: ">",
            left: { kind: "Ident", line: 2, type: "int", name: "x", symbolId: 0 },
            right: { kind: "IntLiteral", line: 2, type: "int", value: 0 },
          },
          body: {
            kind: "Block",
            line: 2,
            type: "void",
            statements: [
              {
                kind: "Print",
                line: 3,
                type: "void",
                expr: { kind: "Ident", line: 3, type: "int", name: "x", symbolId: 0 },
              },
              {
                kind: "Assign",
                line: 4,
                type: "int",
                name: "x",
                symbolId: 0,
                expr: {
                  kind: "BinaryOp",
                  line: 4,
                  type: "int",
                  op: "-",
                  left: { kind: "Ident", line: 4, type: "int", name: "x", symbolId: 0 },
                  right: { kind: "IntLiteral", line: 4, type: "int", value: 1 },
                },
              },
            ],
          },
        },
      ],
    };

    const trace = simulateAstExecution(ast);
    expect(trace.haltedReason).toBe("completed");
    expect(trace.finalOutput).toEqual(["3", "2", "1"]);
    expect(trace.steps.filter((s) => s.branchTaken === "loop-enter").length).toBe(3);
    expect(trace.steps.filter((s) => s.branchTaken === "loop-exit").length).toBe(1);
  });

  it("halts safely on infinite loops at MAX_EXECUTION_STEPS (500)", () => {
    const ast: ASTNodeData = {
      kind: "Program",
      line: 1,
      type: "void",
      statements: [
        {
          kind: "While",
          line: 1,
          type: "void",
          cond: { kind: "BoolLiteral", line: 1, type: "bool", value: true },
          body: {
            kind: "Block",
            line: 1,
            type: "void",
            statements: [
              {
                kind: "Print",
                line: 2,
                type: "void",
                expr: { kind: "IntLiteral", line: 2, type: "int", value: 1 },
              },
            ],
          },
        },
      ],
    };

    const trace = simulateAstExecution(ast);
    expect(trace.haltedReason).toBe("step_limit");
    expect(trace.steps.length).toBe(MAX_EXECUTION_STEPS);
    expect(trace.errorMessage).toContain("500-step safety limit");
  });

  it("catches uninitialized variable reads and division/modulo by zero safely", () => {
    const uninitAst: ASTNodeData = {
      kind: "Program",
      line: 1,
      type: "void",
      statements: [
        { kind: "Decl", line: 1, type: "int", declType: "int", name: "x", symbolId: 0 },
        {
          kind: "Print",
          line: 2,
          type: "void",
          expr: { kind: "Ident", line: 2, type: "int", name: "x", symbolId: 0 },
        },
      ],
    };
    const res1 = simulateAstExecution(uninitAst);
    expect(res1.haltedReason).toBe("runtime_error");
    expect(res1.errorMessage).toContain("before initialization");

    const divZeroAst: ASTNodeData = {
      kind: "Program",
      line: 1,
      type: "void",
      statements: [
        {
          kind: "Print",
          line: 1,
          type: "void",
          expr: {
            kind: "BinaryOp",
            line: 1,
            type: "int",
            op: "/",
            left: { kind: "IntLiteral", line: 1, type: "int", value: 10 },
            right: { kind: "IntLiteral", line: 1, type: "int", value: 0 },
          },
        },
      ],
    };
    const res2 = simulateAstExecution(divZeroAst);
    expect(res2.haltedReason).toBe("runtime_error");
    expect(res2.errorMessage).toContain("division by zero");
  });
});
