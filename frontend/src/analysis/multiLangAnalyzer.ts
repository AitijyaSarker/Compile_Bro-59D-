import type {
  ASTNodeData as AstNode,
  TokenItem as Token,
  SymbolTableEntry as SymbolEntry,
} from "../types/compiler";

export interface Diagnostic {
  stage: "lexer" | "parser" | "semantic";
  severity: "error" | "warning";
  line: number;
  message: string;
}

export interface MultiLangAnalysisResult {
  languageId: string;
  supported: boolean;
  unsupportedReason?: string;
  tokens: Token[];
  parserValid: boolean;
  ast: AstNode | null;
  symbols: SymbolEntry[];
  semanticValid: boolean;
  diagnostics: Diagnostic[];
  tac: string[];
}

interface LangProfile {
  keywords: Set<string>;
  types: Set<string>;
  lineComment: string;
  indentBased: boolean;
}

const C_LIKE_TYPES = new Set([
  "int", "float", "double", "bool", "boolean", "char", "void", "string", "String",
  "long", "short", "var", "let", "const", "auto", "i32", "i64", "f64", "usize",
]);

const PROFILES: Record<string, LangProfile> = {
  python: {
    keywords: new Set(["def", "class", "if", "elif", "else", "while", "for", "in", "return", "import", "from", "as", "print", "True", "False", "None", "and", "or", "not", "break", "continue", "pass"]),
    types: new Set(["int", "float", "str", "bool"]),
    lineComment: "#",
    indentBased: true,
  },
  javascript: {
    keywords: new Set(["function", "const", "let", "var", "if", "else", "while", "for", "return", "import", "from", "export", "true", "false", "null", "undefined", "break", "continue", "class", "new"]),
    types: new Set(["const", "let", "var"]),
    lineComment: "//",
    indentBased: false,
  },
  typescript: {
    keywords: new Set(["function", "const", "let", "var", "if", "else", "while", "for", "return", "import", "from", "export", "true", "false", "null", "undefined", "break", "continue", "interface", "type", "class", "new"]),
    types: new Set(["const", "let", "var", "number", "string", "boolean", "void", "any"]),
    lineComment: "//",
    indentBased: false,
  },
  c: {
    keywords: new Set(["int", "float", "double", "char", "void", "if", "else", "while", "for", "return", "break", "continue", "struct", "sizeof", "true", "false"]),
    types: C_LIKE_TYPES,
    lineComment: "//",
    indentBased: false,
  },
  cpp: {
    keywords: new Set(["int", "float", "double", "char", "void", "bool", "auto", "if", "else", "while", "for", "return", "break", "continue", "class", "struct", "namespace", "using", "true", "false"]),
    types: C_LIKE_TYPES,
    lineComment: "//",
    indentBased: false,
  },
  java: {
    keywords: new Set(["public", "private", "protected", "class", "static", "void", "int", "double", "float", "boolean", "String", "if", "else", "while", "for", "return", "break", "continue", "new", "true", "false", "null"]),
    types: C_LIKE_TYPES,
    lineComment: "//",
    indentBased: false,
  },
  go: {
    keywords: new Set(["package", "import", "func", "var", "const", "if", "else", "for", "return", "break", "continue", "struct", "type", "true", "false", "nil"]),
    types: new Set(["var", "const", "int", "float64", "string", "bool"]),
    lineComment: "//",
    indentBased: false,
  },
  rust: {
    keywords: new Set(["fn", "let", "mut", "const", "if", "else", "while", "for", "in", "loop", "return", "break", "continue", "struct", "impl", "pub", "use", "true", "false"]),
    types: new Set(["let", "i32", "i64", "f64", "bool", "String"]),
    lineComment: "//",
    indentBased: false,
  },
  php: {
    keywords: new Set(["function", "if", "else", "elseif", "while", "for", "foreach", "return", "echo", "break", "continue", "class", "true", "false", "null"]),
    types: new Set(),
    lineComment: "//",
    indentBased: false,
  },
  csharp: {
    keywords: new Set(["using", "namespace", "class", "static", "void", "int", "double", "float", "bool", "string", "var", "if", "else", "while", "for", "return", "break", "continue", "new", "true", "false", "null"]),
    types: C_LIKE_TYPES,
    lineComment: "//",
    indentBased: false,
  },
  ruby: {
    keywords: new Set(["def", "end", "if", "elsif", "else", "while", "for", "in", "return", "puts", "break", "next", "class", "true", "false", "nil"]),
    types: new Set(),
    lineComment: "#",
    indentBased: true,
  },
  kotlin: {
    keywords: new Set(["fun", "val", "var", "if", "else", "while", "for", "in", "return", "break", "continue", "class", "true", "false", "null"]),
    types: new Set(["val", "var", "Int", "Double", "Boolean", "String"]),
    lineComment: "//",
    indentBased: false,
  },
  swift: {
    keywords: new Set(["func", "let", "var", "if", "else", "while", "for", "in", "return", "break", "continue", "class", "struct", "true", "false", "nil"]),
    types: new Set(["let", "var", "Int", "Double", "Bool", "String"]),
    lineComment: "//",
    indentBased: false,
  },
};

function tokenize(code: string, profile: LangProfile): { tokens: Token[]; diagnostics: Diagnostic[] } {
  const tokens: Token[] = [];
  const diagnostics: Diagnostic[] = [];
  const lines = code.split(/\r?\n/);

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineNum = lineIdx + 1;
    const text = lines[lineIdx];
    let i = 0;

    while (i < text.length) {
      const ch = text[i];

      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      // Line comments
      if (
        (profile.lineComment === "//" && text.slice(i, i + 2) === "//") ||
        (profile.lineComment === "#" && ch === "#")
      ) {
        break;
      }

      // Preprocessor directives in C/C++
      if (ch === "#" && profile.lineComment === "//") {
        tokens.push({ type: "DIRECTIVE", lexeme: text.slice(i).trim(), line: lineNum });
        break;
      }

      // String literals
      if (ch === '"' || ch === "'" || ch === "`") {
        const quote = ch;
        let j = i + 1;
        let closed = false;
        while (j < text.length) {
          if (text[j] === "\\" && j + 1 < text.length) {
            j += 2;
            continue;
          }
          if (text[j] === quote) {
            closed = true;
            j++;
            break;
          }
          j++;
        }
        if (!closed) {
          diagnostics.push({
            stage: "lexer",
            severity: "error",
            line: lineNum,
            message: `Unterminated string literal starting with ${quote}.`,
          });
        }
        tokens.push({ type: "STRING_LITERAL", lexeme: text.slice(i, j), line: lineNum });
        i = j;
        continue;
      }

      // Numbers
      if (/[0-9]/.test(ch)) {
        let j = i;
        while (j < text.length && /[0-9._]/.test(text[j])) j++;
        const lexeme = text.slice(i, j);
        tokens.push({
          type: lexeme.includes(".") ? "FLOAT_LITERAL" : "INT_LITERAL",
          lexeme,
          line: lineNum,
        });
        i = j;
        continue;
      }

      // Identifiers & keywords (including PHP $var)
      if (/[a-zA-Z_$]/.test(ch)) {
        let j = i + 1;
        while (j < text.length && /[a-zA-Z0-9_$]/.test(text[j])) j++;
        const lexeme = text.slice(i, j);
        tokens.push({
          type: profile.keywords.has(lexeme) ? "KEYWORD" : "IDENTIFIER",
          lexeme,
          line: lineNum,
        });
        i = j;
        continue;
      }

      // Multi-char operators
      const two = text.slice(i, i + 2);
      if (["==", "!=", "<=", ">=", "&&", "||", "->", "=>", ":=", "++", "--", "+=", "-="].includes(two)) {
        tokens.push({ type: "OPERATOR", lexeme: two, line: lineNum });
        i += 2;
        continue;
      }

      // Single-char operators & delimiters
      if ("+-*/%=<>!&|^~".includes(ch)) {
        tokens.push({ type: "OPERATOR", lexeme: ch, line: lineNum });
        i++;
        continue;
      }
      if ("(){}[];:,.".includes(ch)) {
        tokens.push({ type: "DELIMITER", lexeme: ch, line: lineNum });
        i++;
        continue;
      }

      diagnostics.push({
        stage: "lexer",
        severity: "error",
        line: lineNum,
        message: `Unexpected character '${ch}'.`,
      });
      i++;
    }
  }

  return { tokens, diagnostics };
}

export function analyzeMultiLangCode(languageId: string, code: string): MultiLangAnalysisResult {
  const profile = PROFILES[languageId];
  if (!profile) {
    return {
      languageId,
      supported: false,
      unsupportedReason: `Static analysis parser is not available for '${languageId}'. Execution via Judge0 API remains available.`,
      tokens: [],
      parserValid: false,
      ast: null,
      symbols: [],
      semanticValid: false,
      diagnostics: [],
      tac: [],
    };
  }

  if (code.trim() === "") {
    return {
      languageId,
      supported: true,
      tokens: [],
      parserValid: true,
      ast: null,
      symbols: [],
      semanticValid: true,
      diagnostics: [],
      tac: [],
    };
  }

  const { tokens, diagnostics } = tokenize(code, profile);

  // Check balanced delimiters
  const stack: Array<{ ch: string; line: number }> = [];
  const pairs: Record<string, string> = { "(": ")", "{": "}", "[": "]" };
  const closing: Record<string, string> = { ")": "(", "}": "{", "]": "[" };
  for (const tok of tokens) {
    if (tok.type === "DELIMITER" && pairs[tok.lexeme]) {
      stack.push({ ch: tok.lexeme, line: tok.line });
    } else if (tok.type === "DELIMITER" && closing[tok.lexeme]) {
      const top = stack.pop();
      if (!top || top.ch !== closing[tok.lexeme]) {
        diagnostics.push({
          stage: "parser",
          severity: "error",
          line: tok.line,
          message: `Unmatched closing '${tok.lexeme}'.`,
        });
      }
    }
  }
  for (const unclosed of stack) {
    diagnostics.push({
      stage: "parser",
      severity: "error",
      line: unclosed.line,
      message: `Unclosed '${unclosed.ch}'.`,
    });
  }

  // Group tokens by line to build AST statements, symbol table, semantic checks, and TAC
  const byLine = new Map<number, Token[]>();
  for (const t of tokens) {
    const arr = byLine.get(t.line) ?? [];
    arr.push(t);
    byLine.set(t.line, arr);
  }

  const statements: AstNode[] = [];
  const symbols: SymbolEntry[] = [];
  const declaredInScope = new Map<string, number>();
  const tac: string[] = [];
  let scopeLevel = 0;
  let tempCounter = 0;
  let labelCounter = 0;
  let loopDepth = 0;
  let funcDepth = 0;

  const sortedLines = [...byLine.keys()].sort((a, b) => a - b);
  for (const lineNum of sortedLines) {
    const lineTokens = byLine.get(lineNum)!;
    const first = lineTokens[0];

    for (const t of lineTokens) {
      if (t.lexeme === "{") scopeLevel++;
      if (t.lexeme === "}") scopeLevel = Math.max(0, scopeLevel - 1);
    }

    // Function / method definition
    if (
      first.lexeme === "def" ||
      first.lexeme === "function" ||
      first.lexeme === "func" ||
      first.lexeme === "fn" ||
      first.lexeme === "fun"
    ) {
      funcDepth++;
      const nameTok = lineTokens.find((t, idx) => idx > 0 && t.type === "IDENTIFIER");
      const fnName = nameTok?.lexeme ?? "anonymous";
      symbols.push({
        name: fnName,
        type: "function",
        scope: scopeLevel,
        scopeDepth: scopeLevel,
        scopeName: scopeLevel === 0 ? "global" : `block_${scopeLevel}`,
        lineDeclared: lineNum,
      });
      statements.push({ kind: "FunctionDecl", type: "void", name: fnName, line: lineNum });
      tac.push(`func ${fnName}:`);
      continue;
    }

    // Control flow
    if (first.lexeme === "if" || first.lexeme === "elif" || first.lexeme === "elsif") {
      const cond = lineTokens.slice(1).map((t) => t.lexeme).join(" ").replace(/[:{]$/, "").trim();
      const lbl = `L${labelCounter++}`;
      statements.push({ kind: "If", type: "void", line: lineNum, cond: { kind: "Expr", type: "bool", line: lineNum, name: cond } });
      tac.push(`ifFalse (${cond || "cond"}) goto ${lbl}`);
      continue;
    }

    if (first.lexeme === "while" || first.lexeme === "for" || first.lexeme === "loop") {
      loopDepth++;
      const cond = lineTokens.slice(1).map((t) => t.lexeme).join(" ").replace(/[:{]$/, "").trim();
      const lbl = `L${labelCounter++}`;
      statements.push({ kind: "While", type: "void", line: lineNum, cond: { kind: "Expr", type: "bool", line: lineNum, name: cond } });
      tac.push(`${lbl}:`);
      tac.push(`ifFalse (${cond || "cond"}) goto L${labelCounter++}`);
      continue;
    }

    if (first.lexeme === "break" || first.lexeme === "continue") {
      if (loopDepth === 0) {
        diagnostics.push({
          stage: "semantic",
          severity: "error",
          line: lineNum,
          message: `'${first.lexeme}' used outside of a loop.`,
        });
      }
      statements.push({ kind: first.lexeme === "break" ? "Break" : "Continue", type: "void", line: lineNum });
      continue;
    }

    if (first.lexeme === "return") {
      if (funcDepth === 0 && !["c", "cpp", "java", "csharp"].includes(languageId)) {
        diagnostics.push({
          stage: "semantic",
          severity: "warning",
          line: lineNum,
          message: `'return' used at top level outside a function.`,
        });
      }
      const expr = lineTokens.slice(1).map((t) => t.lexeme).join(" ").replace(/;$/, "").trim();
      statements.push({ kind: "Return", type: "void", line: lineNum });
      tac.push(expr ? `return ${expr}` : "return");
      continue;
    }

    // Print / echo / console.log / puts
    if (
      first.lexeme === "print" ||
      first.lexeme === "echo" ||
      first.lexeme === "puts" ||
      lineTokens.slice(0, 3).map((t) => t.lexeme).join("") === "console.log"
    ) {
      const expr = lineTokens.slice(1).map((t) => t.lexeme).join(" ").replace(/;$/, "").trim();
      statements.push({ kind: "Print", type: "void", line: lineNum });
      tac.push(`print ${expr}`);
      continue;
    }

    // Variable declaration or assignment
    const eqIdx = lineTokens.findIndex((t) => t.lexeme === "=" || t.lexeme === ":=");
    if (eqIdx > 0) {
      const lhsTokens = lineTokens.slice(0, eqIdx);
      const isDecl = lhsTokens.some((t) => profile.types.has(t.lexeme));
      const varTok = [...lhsTokens].reverse().find((t) => t.type === "IDENTIFIER");
      if (varTok) {
        if (isDecl) {
          const prevScope = declaredInScope.get(varTok.lexeme);
          if (prevScope === scopeLevel) {
            diagnostics.push({
              stage: "semantic",
              severity: "error",
              line: lineNum,
              message: `Redeclaration of '${varTok.lexeme}' in the same scope.`,
            });
          } else {
            declaredInScope.set(varTok.lexeme, scopeLevel);
            symbols.push({
              name: varTok.lexeme,
              type: lhsTokens.find((t) => profile.types.has(t.lexeme))?.lexeme ?? "inferred",
              scope: scopeLevel,
              scopeDepth: scopeLevel,
              scopeName: scopeLevel === 0 ? "global" : `block_${scopeLevel}`,
              lineDeclared: lineNum,
            });
          }
        } else if (!declaredInScope.has(varTok.lexeme)) {
          declaredInScope.set(varTok.lexeme, scopeLevel);
          symbols.push({
            name: varTok.lexeme,
            type: "inferred",
            scope: scopeLevel,
            scopeDepth: scopeLevel,
            scopeName: scopeLevel === 0 ? "global" : `block_${scopeLevel}`,
            lineDeclared: lineNum,
          });
        }

        const rhsTokens = lineTokens.slice(eqIdx + 1).filter((t) => t.lexeme !== ";");
        const rhsText = rhsTokens.map((t) => t.lexeme).join(" ");

        // Check literal division by zero
        for (let k = 0; k < rhsTokens.length - 1; k++) {
          if (
            (rhsTokens[k].lexeme === "/" || rhsTokens[k].lexeme === "%") &&
            (rhsTokens[k + 1].lexeme === "0" || rhsTokens[k + 1].lexeme === "0.0")
          ) {
            diagnostics.push({
              stage: "semantic",
              severity: "error",
              line: lineNum,
              message: `Potential division or modulo by zero.`,
            });
          }
        }

        statements.push({
          kind: isDecl ? "VarDeclAssign" : "Assign",
          type: "void",
          name: varTok.lexeme,
          line: lineNum,
        });
        if (rhsTokens.length > 1) {
          const tmp = `t${tempCounter++}`;
          tac.push(`${tmp} = ${rhsText}`);
          tac.push(`${varTok.lexeme} = ${tmp}`);
        } else {
          tac.push(`${varTok.lexeme} = ${rhsText || "0"}`);
        }
        continue;
      }
    }

    // Fallback statement node
    if (first.lexeme !== "{" && first.lexeme !== "}") {
      statements.push({
        kind: "Statement",
        type: "void",
        line: lineNum,
        name: lineTokens.map((t) => t.lexeme).join(" "),
      });
    }
  }

  const parserValid = !diagnostics.some((d) => d.stage === "lexer" || d.stage === "parser");
  const semanticValid = !diagnostics.some((d) => d.stage === "semantic" && d.severity === "error");

  return {
    languageId,
    supported: true,
    tokens,
    parserValid,
    ast: statements.length > 0 ? { kind: "Program", type: "void", line: 1, statements } : null,
    symbols,
    semanticValid,
    diagnostics,
    tac,
  };
}
