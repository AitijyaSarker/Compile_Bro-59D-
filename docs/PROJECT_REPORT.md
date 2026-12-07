# CompileBRO — Compiler Construction Lab Project Report

**Course:** Compiler Construction Laboratory  
**Institution:** Metropolitan University, Bangladesh — Department of Computer Science and Engineering  
**Project Title:** Design and Implement a Mini Programming Language Compiler using Flex and Bison (`CompileBRO`)  
**Team Members:**
- **Aitijya Sarker Atibo** (`AitijyaSarker`)
- **Tanmoy Paul** (`tanmoyp123`)

---

## 1. Introduction

Compilers translate human-readable source programs into structured intermediate or target representations by coordinating lexical analysis, syntax analysis, semantic validation, symbol management, and intermediate code generation. **CompileBRO** implements the complete mandatory **Compiler Construction Lab** front-end pipeline in **C (C11)** using **Flex** and **Bison**, and pairs it with an interactive web platform (**Compiler Studio**, **Live AST Execution**, **Multi-Language Mode B**, **Algorithm Visualizer**, and **Game Mode**) for demonstration and computer science education.

This report clearly separates:
- **Mandatory Core Compiler (`src/`):** Flex lexer, Bison parser, AST builder, scoped symbol table, semantic/type checker, and Three-Address Code (TAC) generator.
- **Additional Platform Features (`server/`, `runner/`, `frontend/`):** Express REST API, Judge0/Docker Mode B execution, browser AST interpreter, algorithm visualizer, and gamified challenges.

---

## 2. Project Objectives

1. Implement a complete, deterministic 6-stage compiler front-end (`Lexer -> Parser -> AST -> Symbol Table -> Semantic Analyzer -> TAC`) for the fixed mini-language specification.
2. Detect and report lexical, syntax, and semantic errors with accurate line numbers and human-readable diagnostics.
3. Support nested block scoping (`{ ... }`) with variable shadowing and collision-free TAC temporary/variable naming.
4. Validate all compiler stages through automated valid and invalid `.mc` test programs.
5. Provide an interactive educational IDE and visualization layer without altering core compiler semantics.

---

## 3. Language Specification

### 3.1 Data Types
- `int` — Signed integer
- `float` — Floating-point number
- `bool` — Boolean (`true` / `false`)

### 3.2 Statements Supported
- Variable declarations: `int x;`, `float y;`, `bool flag;`
- Assignments: `x = 5;`
- Arithmetic, relational, and logical expressions
- Conditional branching: `if (cond) { ... }` and `if (cond) { ... } else { ... }`
- Iteration: `while (cond) { ... }`
- Output: `print expr;`
- Nested blocks: `{ ... }` with lexical scoping

### 3.3 Operators
| Category | Operators |
| :--- | :--- |
| Arithmetic | `+`, `-`, `*`, `/`, `%` |
| Relational | `<`, `>`, `<=`, `>=`, `==`, `!=` |
| Logical | `&&`, `\|\|`, `!` |

---

## 4. Formal Context-Free Grammar (CFG)

The grammar implemented in `src/parser/parser.y` defines:

```bnf
program       -> stmt_list

stmt_list     -> stmt_list stmt
               | ε

stmt          -> decl_stmt
               | assign_stmt
               | if_stmt
               | while_stmt
               | print_stmt
               | block_stmt
               | error ';'

decl_stmt     -> type IDENTIFIER ';'
type          -> INT | FLOAT | BOOL
assign_stmt   -> IDENTIFIER '=' expr ';'
if_stmt       -> IF '(' expr ')' block_stmt
               | IF '(' expr ')' block_stmt ELSE block_stmt
while_stmt    -> WHILE '(' expr ')' block_stmt
print_stmt    -> PRINT expr ';'
block_stmt    -> '{' stmt_list '}'

expr          -> expr OR expr
               | expr AND expr
               | expr EQ expr | expr NE expr
               | expr LT expr | expr GT expr | expr LE expr | expr GE expr
               | expr '+' expr | expr '-' expr
               | expr '*' expr | expr '/' expr | expr '%' expr
               | '!' expr | '-' expr %prec UMINUS
               | '(' expr ')'
               | IDENTIFIER | INT_LITERAL | FLOAT_LITERAL | BOOL_LITERAL
```

### Precedence and Associativity (Lowest to Highest)
1. `||` (left-associative)
2. `&&` (left-associative)
3. `==`, `!=` (left-associative)
4. `<`, `>`, `<=`, `>=` (left-associative)
5. `+`, `-` (left-associative)
6. `*`, `/`, `%` (left-associative)
7. `!`, unary `-` (`UMINUS`, right-associative)

Because `if_stmt` requires `block_stmt` (`{ ... }`) for both `if` and `else` branches, the grammar avoids classic dangling-else ambiguity.

---

## 5. Compiler Architecture and Workflow

```text
Source (.mc)
   │
   ▼
[1. Lexical Analyzer (Flex: src/lexer/lexer.l)] ──> Token Stream + Lexical Errors
   │
   ▼
[2. Syntax Analyzer (Bison: src/parser/parser.y)] ──> Parse Validation + Error Recovery
   │
   ▼
[3. AST Builder (src/ast/ast.c)] ──────────────────> Hierarchical AST
   │
   ├──> [4. Symbol Table (src/symbol_table/symbol_table.c)]
   │
   ▼
[5. Semantic Analyzer (src/semantic/semantic.c)] ──> Type & Scope Validation
   │
   ▼
[6. TAC Generator (src/tac/tac.c)] ────────────────> Linear Three-Address Code
```

---

## 6. Lexical Analyzer Design (Flex)

Implemented in `src/lexer/lexer.l`:
- Recognizes keywords (`int`, `float`, `bool`, `if`, `else`, `while`, `print`, `true`, `false`) before generic identifiers (`[a-zA-Z_][a-zA-Z0-9_]*`).
- Recognizes integer (`[0-9]+`) and floating-point (`[0-9]+\.[0-9]+`) literals.
- Discards whitespace (`[ \t\r\n]+`), single-line comments (`//...`), and block comments (`/* ... */`), while reporting unterminated block comments with line numbers.
- Reports any unrecognized character sequence as a lexical error with its exact line number.

---

## 7. Syntax Analyzer Design (Bison)

Implemented in `src/parser/parser.y`:
- Uses `%define parse.error verbose` for descriptive syntax error reporting with line numbers.
- Implements basic panic-mode error recovery (`stmt -> error ';'`) so compilation can continue reporting diagnostics after a malformed statement.

---

## 8. AST Design and Representation

Implemented in `src/ast/ast.h` and `src/ast/ast.c`:
- Represents program constructs using typed AST nodes (`NODE_PROGRAM`, `NODE_DECL`, `NODE_ASSIGN`, `NODE_IF`, `NODE_WHILE`, `NODE_PRINT`, `NODE_BLOCK`, `NODE_BINOP`, `NODE_UNOP`, `NODE_LITERAL`, `NODE_IDENT`).
- Emits structured JSON (including resolved `symbolId` references) for both CLI inspection and the Compiler Studio UI.

---

## 9. Symbol Table and Scope Management

Implemented in `src/symbol_table/symbol_table.h` and `src/symbol_table/symbol_table.c`:
- Stores `name`, `type` (`int`, `float`, `bool`), `scope` level, `lineDeclared`, and unique `symbolId`.
- Supports nested lexical scopes (`enter_scope` / `exit_scope`) so variables declared inside `if` or `while` blocks are invisible outside those blocks, while inner declarations can shadow outer variables cleanly.

---

## 10. Semantic Analysis and Type Checking

Implemented in `src/semantic/semantic.c`:
Enforces all 6 mandatory semantic checks with line-numbered diagnostics:
1. **Undeclared variable use** (`err_undeclared.mc`)
2. **Same-scope redeclaration** (`err_redeclaration.mc`)
3. **Scope violation** — using a block-local variable outside its block (`err_scope_violation.mc`)
4. **Type mismatch** — e.g., `bool b = 5 + 3.2;` (`err_type_mismatch.mc`)
5. **Invalid assignment** — incompatible RHS/LHS types (`err_invalid_assignment.mc`)
6. **Invalid expressions** — e.g., logical operators applied to numeric operands (`err_invalid_expression.mc`)

---

## 11. Intermediate Code Generation (Three-Address Code)

Implemented in `src/tac/tac.c`:
- Generates linear Three-Address Code using temporary variables (`t0`, `t1`, ...) and labels (`L0`, `L1`, ...).
- Respects operator precedence, emits conditional/unconditional jumps (`ifFalse ... goto Lx`, `goto Ly`) for `if`/`if-else`/`while`, and emits `print` instructions.
- Uses collision-free variable naming for shadowed variables (verified by `tests/valid_tac_collision.mc`).

### Sample Program (`examples/sample_manual.mc`)
```c
int x;
int y;
bool flag;
x = 10;
y = 0;
flag = true;
while (x > 0) {
    y = y + x;
    x = x - 1;
}
if (flag == true) {
    print y;
} else {
    print x;
}
```

---

## 12. Platform Features (Beyond Mandatory Core)

- **Compiler Studio (Mode A):** Monaco editor with live debounced analysis, 8-tab Pipeline Inspector, and browser **Live Code Execution** (`frontend/src/interpreter/astInterpreter.ts`).
- **Multi-Language Studio (Mode B):** 13-language execution via backend-isolated Judge0-compatible REST API (`runner/sandbox/judge0Sandbox.ts`) or Docker sandbox (`runner/sandbox/dockerSandbox.ts`).
- **Algorithm Visualizer:** Step-by-step visualization and learning catalog for 7 sorting and searching algorithms (`frontend/src/algorithms/`).
- **Game Mode:** Gamified challenges with XP, Gems, Levels, Daily Challenges, hints, and badges (`frontend/src/game/`).

---

## 13. Application Screenshots

![Compiler Studio Mode A](screenshots/01-compiler-studio-mode-a.png)
*Figure 1: Compiler Studio (Mode A) after compiling a mini-language program.*

![Lexical Tokens](screenshots/02-lexical-tokens.png)
*Figure 2: Lexical Analyzer token stream.*

![AST Visualization](screenshots/03-parser-ast.png)
*Figure 3: Parser and Abstract Syntax Tree view.*

![Symbol Table](screenshots/04-symbol-table-semantic.png)
*Figure 4: Scoped Symbol Table and Semantic Analysis.*

![TAC Output](screenshots/05-tac-output.png)
*Figure 5: Three-Address Code (TAC) output.*

![Live Code Execution](screenshots/06-live-code-execution.png)
*Figure 6: Live AST execution with Variable Watch and expression steps.*

![Mode B Judge0](screenshots/07-mode-b-judge0.png)
*Figure 7: Multi-Language Studio (Mode B) executing Python via Judge0.*

![Algorithm Visualizer](screenshots/08-algorithm-visualizer.png)
*Figure 8: Algorithm Visualizer step-by-step array animation.*

![Game Mode](screenshots/09-game-mode.png)
*Figure 9: Game Mode dashboard, Daily Challenge, and challenge cards.*

---

## 14. Testing Strategy and Test Results

- **Custom Compiler (`mingw32-make test`):** **17 / 17 passed** (`tests/run_tests.ps1`), covering valid programs, dangling-else, shadowing, TAC collision, unary expressions, lexical errors, syntax recovery, and all 6 semantic error categories.
- **Backend (`server/` — `npm run build; npm test`):** `tsc --noEmit` exit `0`; **4 test files, 36 / 36 tests passed** (`tsxRuntime.test.ts`, `execute.api.test.ts`, `judge0.sandbox.test.ts`, `compiler.api.test.ts`).
- **Frontend (`frontend/` — `npm run build; npm test`):** `tsc -b && vite build` exit `0`; **11 test files, 91 / 91 tests passed**.

---

## 15. Challenges and Solutions

1. **Variable Shadowing in TAC:** Resolved by assigning unique `symbolId`s in `symbol_table.c` and emitting collision-free TAC identifiers.
2. **Live Editor Responsiveness vs. Stale Responses:** Resolved using 350 ms debouncing, `AbortController`, and monotonic `requestIdRef` guards in `CompilerStudio.tsx`.
3. **Fail-Closed Multi-Language Security:** Resolved by keeping `JUDGE0_API_KEY` strictly in backend `server/.env` and disabling execution when unconfigured.

---

## 16. Limitations and Future Improvements

- Mode A targets the fixed lab-manual language subset (no arrays or user-defined functions).
- Mode B remote execution requires a valid `JUDGE0_API_KEY` or local Docker daemon.
- Future work includes adding optional language extensions (arrays, functions) and TAC constant-folding optimizations.

---

## 17. Conclusion

CompileBRO fulfills all mandatory Compiler Construction Lab requirements with a verified 6-stage Flex/Bison/C front-end, comprehensive automated tests, and an integrated web IDE for interactive learning and demonstration.

---

## 18. References

1. Metropolitan University, Bangladesh — *Compiler Construction Lab Project Manual*.
2. Levine, J. (2009). *Flex & Bison*. O'Reilly Media.
3. Aho, A. V., Lam, M. S., Sethi, R., & Ullman, J. D. (2006). *Compilers: Principles, Techniques, and Tools* (2nd ed.). Pearson.
