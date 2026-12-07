# Academic Compiler Test Suite — Expected Results Reference

| Test File | Category | Expected Outcome | Expected Stage / Error Kind |
| :--- | :--- | :--- | :--- |
| `examples/sample_manual.mc` | Valid (Manual 5.5) | Pass | Generates tokens, AST, symbol table, and TAC (`while` + `if-else` labels/jumps) |
| `examples/tac_precedence.mc` | Valid (Precedence & Scope) | Pass | `t1 = b * 2`, `t2 = a + t1`, inner `bonus` scoped to `if-then` |
| `tests/valid_program.mc` | Valid (Comprehensive) | Pass | All types (`int`, `float`, `bool`), nested `while` scope, `if-else`, comments |
| `tests/valid_empty.mc` | Valid (Edge Case) | Pass | Empty translation unit (comments only); succeeds with empty TAC |
| `tests/valid_dangling_else.mc` | Valid (Edge Case) | Pass | `else` binds to inner `if` (verified by TAC label/jump structure) |
| `tests/valid_shadowing.mc` | Valid (Edge Case) | Pass | Inner `x` becomes `x@1` in TAC; outer `x` is `x@0` (`t1 = x@0 + 3`) |
| `tests/valid_tac_collision.mc` | Valid (Regression) | Pass | Distinct TAC IDs (`x_1@0`, `x@1`, `x@2`, `x@3`) with zero collisions |
| `tests/valid_unary.mc` | Valid (Edge Case) | Pass | Unary `-` on literals and identifiers (`t1 = -5`, `t3 = -x`) |
| `tests/err_lexical.mc` | Lexical Error | Fail | `lexical` — reports invalid tokens `@` (line 3) and `$` (line 4) |
| `tests/err_lexical_comment.mc` | Lexical Error | Fail | `lexical` — reports unterminated block comment starting at line 4 |
| `tests/err_syntax.mc` | Syntax Error | Fail | `syntax` — reports syntax errors with line numbers and error recovery |
| `tests/err_undeclared.mc` | Semantic Error | Fail | `semantic` (`UndeclaredVariable`) — `b` (line 4) and `c` (line 5) |
| `tests/err_redeclaration.mc` | Semantic Error | Fail | `semantic` (`Redeclaration`) — `x` redeclared at line 3 |
| `tests/err_scope_violation.mc` | Semantic Error | Fail | `semantic` (`ScopeViolation`) — `secret` used outside `if` block at line 11 |
| `tests/err_type_mismatch.mc` | Semantic Error | Fail | `semantic` (`TypeMismatch`) — `bool b = 5 + 3.2;` at line 2, `if (x + 1)` at line 5 |
| `tests/err_invalid_assignment.mc` | Semantic Error | Fail | `semantic` (`InvalidAssignment`) — `bool` -> `int` (line 5), `float` -> `int` (line 6) |
| `tests/err_invalid_expression.mc` | Semantic Error | Fail | `semantic` (`InvalidExpression`) — `&&` on `int`, `!` on `int`, `%` on `float` |
