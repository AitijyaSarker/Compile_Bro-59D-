import { describe, expect, it } from "vitest";
import { analyzeMultiLangCode } from "../multiLangAnalyzer";

describe("Multi-Language Static Analyzer (Mode B)", () => {
  it("tokenizes, parses AST, extracts symbols, and generates TAC for Python", () => {
    const code = `def add(a, b):\n    x = a + b\n    print x\n`;
    const res = analyzeMultiLangCode("python", code);

    expect(res.supported).toBe(true);
    expect(res.parserValid).toBe(true);
    expect(res.semanticValid).toBe(true);
    expect(res.tokens.some((t) => t.type === "KEYWORD" && t.lexeme === "def")).toBe(true);
    expect(res.ast?.kind).toBe("Program");
    expect(res.symbols.some((s) => s.name === "add" && s.type === "function")).toBe(true);
    expect(res.symbols.some((s) => s.name === "x")).toBe(true);
    expect(res.tac.some((line) => line.includes("func add:"))).toBe(true);
    expect(res.tac.some((line) => line.includes("t0 = a + b"))).toBe(true);
  });

  it("detects syntax errors (unclosed delimiters) and semantic errors (break outside loop, zero division)", () => {
    const jsErr = analyzeMultiLangCode("javascript", "const x = 10 / 0;\nbreak;\nif (x > 0) {\n");
    expect(jsErr.parserValid).toBe(false);
    expect(jsErr.semanticValid).toBe(false);
    expect(jsErr.diagnostics.some((d) => d.stage === "parser" && d.message.includes("Unclosed"))).toBe(true);
    expect(jsErr.diagnostics.some((d) => d.stage === "semantic" && d.message.includes("break"))).toBe(true);
    expect(jsErr.diagnostics.some((d) => d.stage === "semantic" && d.message.includes("division"))).toBe(true);
  });

  it("detects same-scope redeclaration in C++ and Go", () => {
    const cppRes = analyzeMultiLangCode("cpp", "int a = 1;\nint a = 2;\n");
    expect(cppRes.semanticValid).toBe(false);
    expect(cppRes.diagnostics.some((d) => d.message.includes("Redeclaration of 'a'"))).toBe(true);

    const goRes = analyzeMultiLangCode("go", "func main() {\n  var count = 5\n}\n");
    expect(goRes.supported).toBe(true);
    expect(goRes.parserValid).toBe(true);
    expect(goRes.symbols.some((s) => s.name === "main")).toBe(true);
    expect(goRes.symbols.some((s) => s.name === "count")).toBe(true);
  });

  it("returns honest unsupported state for unknown languages and clean empty state", () => {
    const unk = analyzeMultiLangCode("brainfuck", "+++");
    expect(unk.supported).toBe(false);
    expect(unk.unsupportedReason).toContain("not available");

    const empty = analyzeMultiLangCode("python", "   \n  ");
    expect(empty.supported).toBe(true);
    expect(empty.tokens).toEqual([]);
    expect(empty.ast).toBeNull();
  });
});
