#!/usr/bin/env bash
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if [ -x "$ROOT_DIR/build/compilebro_cc" ]; then
    COMPILER="$ROOT_DIR/build/compilebro_cc"
elif [ -x "$ROOT_DIR/build/compilebro_cc.exe" ]; then
    COMPILER="$ROOT_DIR/build/compilebro_cc.exe"
else
    echo "Error: compiler binary not found in $ROOT_DIR/build/. Run 'make all' first." >&2
    exit 1
fi

if python3 --version >/dev/null 2>&1; then
    PYTHON_BIN="python3"
elif python --version >/dev/null 2>&1; then
    PYTHON_BIN="python"
else
    echo "Error: python3 or python is required to validate JSON output." >&2
    exit 1
fi

"$PYTHON_BIN" - "$COMPILER" "$SCRIPT_DIR" <<'PYEOF'
import json
import os
import subprocess
import sys

compiler = sys.argv[1]
script_dir = sys.argv[2]

tests = [
    {"file": "../examples/sample_manual.mc",  "expect_success": True,  "stage": None,       "kind": None,                 "desc": "Manual Section 5.5 sample program"},
    {"file": "../examples/tac_precedence.mc", "expect_success": True,  "stage": None,       "kind": None,                 "desc": "Precedence & nested scope example"},
    {"file": "valid_program.mc",              "expect_success": True,  "stage": None,       "kind": None,                 "desc": "Non-trivial valid program"},
    {"file": "valid_empty.mc",                "expect_success": True,  "stage": None,       "kind": None,                 "desc": "Empty input (comments only)", "allow_empty_tac": True},
    {"file": "valid_dangling_else.mc",        "expect_success": True,  "stage": None,       "kind": None,                 "desc": "Dangling-else binds to inner if"},
    {"file": "valid_shadowing.mc",            "expect_success": True,  "stage": None,       "kind": None,                 "desc": "Nested-scope variable shadowing & outer lookup", "check_shadow_tac": True},
    {"file": "valid_tac_collision.mc",        "expect_success": True,  "stage": None,       "kind": None,                 "desc": "Collision-free TAC naming (x_1 vs shadowed x)", "check_collision_tac": True},
    {"file": "valid_unary.mc",                "expect_success": True,  "stage": None,       "kind": None,                 "desc": "Unary minus expressions"},
    {"file": "err_lexical.mc",                "expect_success": False, "stage": "lexical",  "kind": "LexicalError",       "desc": "Invalid tokens (@, $)"},
    {"file": "err_lexical_comment.mc",        "expect_success": False, "stage": "lexical",  "kind": "LexicalError",       "desc": "Unterminated block comment"},
    {"file": "err_syntax.mc",                 "expect_success": False, "stage": "syntax",   "kind": "SyntaxError",        "desc": "Syntax errors with recovery"},
    {"file": "err_undeclared.mc",             "expect_success": False, "stage": "semantic", "kind": "UndeclaredVariable", "desc": "Undeclared variable use"},
    {"file": "err_redeclaration.mc",          "expect_success": False, "stage": "semantic", "kind": "Redeclaration",      "desc": "Same-scope redeclaration"},
    {"file": "err_scope_violation.mc",        "expect_success": False, "stage": "semantic", "kind": "ScopeViolation",     "desc": "Inner block variable used outside"},
    {"file": "err_type_mismatch.mc",          "expect_success": False, "stage": "semantic", "kind": "TypeMismatch",       "desc": "Type mismatch (bool b = 5 + 3.2;)"},
    {"file": "err_invalid_assignment.mc",     "expect_success": False, "stage": "semantic", "kind": "InvalidAssignment",  "desc": "Invalid assignment types"},
    {"file": "err_invalid_expression.mc",     "expect_success": False, "stage": "semantic", "kind": "InvalidExpression",  "desc": "Invalid operator operand types"},
]

passed = 0
failed = 0

for t in tests:
    path = os.path.normpath(os.path.join(script_dir, t["file"]))
    proc = subprocess.run([compiler, "--json", path], capture_output=True, text=True)
    ok = True
    try:
        data = json.loads(proc.stdout)
    except Exception as exc:
        print(f"[FAIL] {t['file']} - {t['desc']} (invalid JSON: {exc})")
        failed += 1
        continue

    if data.get("success") != t["expect_success"]:
        ok = False
    if t["expect_success"] and proc.returncode != 0:
        ok = False
    if not t["expect_success"] and proc.returncode == 0:
        ok = False
    if data.get("failedStage") != t["stage"]:
        ok = False

    if t["stage"] == "lexical" and len(data.get("lexicalErrors", [])) == 0:
        ok = False
    if t["stage"] == "syntax" and len(data.get("parserStatus", {}).get("errors", [])) == 0:
        ok = False
    if t["stage"] == "semantic":
        kinds = [d.get("kind") for d in data.get("semanticDiagnostics", [])]
        if t["kind"] not in kinds:
            ok = False

    if t["expect_success"] and not t.get("allow_empty_tac") and len(data.get("tac", [])) == 0:
        ok = False

    if t.get("check_shadow_tac"):
        tac_text = "\n".join(data.get("tac", []))
        if "x@0 = 1" not in tac_text or "x@1 = 2" not in tac_text or "print x@1" not in tac_text or "t1 = x@0 + 3" not in tac_text:
            ok = False

    if t.get("check_collision_tac"):
        tac_text = "\n".join(data.get("tac", []))
        expected_lines = ["x_1@0 = 10", "x@1 = 1", "x@2 = 20", "x@3 = 30", "print x@3", "print x@2", "print x@1", "print x_1@0"]
        if any(line not in tac_text for line in expected_lines):
            ok = False

    if ok:
        print(f"[PASS] {t['file']} - {t['desc']}")
        passed += 1
    else:
        print(f"[FAIL] {t['file']} - {t['desc']} (success={data.get('success')}, stage={data.get('failedStage')}, exit={proc.returncode})")
        failed += 1

print(f"\nSummary: {passed} passed, {failed} failed out of {len(tests)} tests.")
sys.exit(1 if failed > 0 else 0)
PYEOF
