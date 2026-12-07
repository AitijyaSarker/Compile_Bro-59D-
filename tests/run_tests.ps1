$ErrorActionPreference = "Stop"

$compiler = Join-Path $PSScriptRoot "..\build\compilebro_cc.exe"
if (-not (Test-Path $compiler)) {
    Write-Error "Compiler binary not found at $compiler. Run 'mingw32-make all' first."
    exit 1
}

$tests = @(
    @{ File = "..\examples\sample_manual.mc";  ExpectSuccess = $true;  ExpectStage = $null;       ExpectKind = $null;                Desc = "Manual Section 5.5 sample program" },
    @{ File = "..\examples\tac_precedence.mc"; ExpectSuccess = $true;  ExpectStage = $null;       ExpectKind = $null;                Desc = "Precedence & nested scope example" },
    @{ File = "valid_program.mc";              ExpectSuccess = $true;  ExpectStage = $null;       ExpectKind = $null;                Desc = "Non-trivial valid program" },
    @{ File = "valid_empty.mc";                ExpectSuccess = $true;  ExpectStage = $null;       ExpectKind = $null;                Desc = "Empty input (comments only)"; AllowEmptyTac = $true },
    @{ File = "valid_dangling_else.mc";        ExpectSuccess = $true;  ExpectStage = $null;       ExpectKind = $null;                Desc = "Dangling-else binds to inner if" },
    @{ File = "valid_shadowing.mc";            ExpectSuccess = $true;  ExpectStage = $null;       ExpectKind = $null;                Desc = "Nested-scope variable shadowing & outer lookup"; CheckShadowTac = $true },
    @{ File = "valid_tac_collision.mc";        ExpectSuccess = $true;  ExpectStage = $null;       ExpectKind = $null;                Desc = "Collision-free TAC naming (x_1 vs shadowed x)"; CheckCollisionTac = $true },
    @{ File = "valid_unary.mc";                ExpectSuccess = $true;  ExpectStage = $null;       ExpectKind = $null;                Desc = "Unary minus expressions" },
    @{ File = "err_lexical.mc";                ExpectSuccess = $false; ExpectStage = "lexical";  ExpectKind = "LexicalError";       Desc = "Invalid tokens (@, $)" },
    @{ File = "err_lexical_comment.mc";        ExpectSuccess = $false; ExpectStage = "lexical";  ExpectKind = "LexicalError";       Desc = "Unterminated block comment" },
    @{ File = "err_syntax.mc";                 ExpectSuccess = $false; ExpectStage = "syntax";   ExpectKind = "SyntaxError";        Desc = "Syntax errors with recovery" },
    @{ File = "err_undeclared.mc";             ExpectSuccess = $false; ExpectStage = "semantic"; ExpectKind = "UndeclaredVariable"; Desc = "Undeclared variable use" },
    @{ File = "err_redeclaration.mc";          ExpectSuccess = $false; ExpectStage = "semantic"; ExpectKind = "Redeclaration";      Desc = "Same-scope redeclaration" },
    @{ File = "err_scope_violation.mc";        ExpectSuccess = $false; ExpectStage = "semantic"; ExpectKind = "ScopeViolation";     Desc = "Inner block variable used outside" },
    @{ File = "err_type_mismatch.mc";          ExpectSuccess = $false; ExpectStage = "semantic"; ExpectKind = "TypeMismatch";       Desc = "Type mismatch (bool b = 5 + 3.2;)" },
    @{ File = "err_invalid_assignment.mc";     ExpectSuccess = $false; ExpectStage = "semantic"; ExpectKind = "InvalidAssignment";  Desc = "Invalid assignment types" },
    @{ File = "err_invalid_expression.mc";     ExpectSuccess = $false; ExpectStage = "semantic"; ExpectKind = "InvalidExpression";  Desc = "Invalid operator operand types" }
)

$passed = 0
$failed = 0

foreach ($t in $tests) {
    $path = Join-Path $PSScriptRoot $t.File
    $raw = & $compiler --json $path 2>$null
    $exitCode = $LASTEXITCODE
    $json = $raw | ConvertFrom-Json

    $ok = $true
    if ($json.success -ne $t.ExpectSuccess) { $ok = $false }
    if ($t.ExpectSuccess -and $exitCode -ne 0) { $ok = $false }
    if (-not $t.ExpectSuccess -and $exitCode -eq 0) { $ok = $false }
    if ($json.failedStage -ne $t.ExpectStage) { $ok = $false }

    if ($t.ExpectStage -eq "lexical" -and $json.lexicalErrors.Count -eq 0) { $ok = $false }
    if ($t.ExpectStage -eq "syntax" -and $json.parserStatus.errors.Count -eq 0) { $ok = $false }
    if ($t.ExpectStage -eq "semantic") {
        $kinds = $json.semanticDiagnostics | ForEach-Object { $_.kind }
        if ($kinds -notcontains $t.ExpectKind) { $ok = $false }
    }
    if ($t.ExpectSuccess -and -not $t.AllowEmptyTac -and $json.tac.Count -eq 0) { $ok = $false }
    if ($t.CheckShadowTac) {
        $tacText = $json.tac -join "`n"
        if ($tacText -notmatch "x@0 = 1" -or $tacText -notmatch "x@1 = 2" -or $tacText -notmatch "print x@1" -or $tacText -notmatch "t1 = x@0 \+ 3") {
            $ok = $false
        }
    }
    if ($t.CheckCollisionTac) {
        $tacText = $json.tac -join "`n"
        if ($tacText -notmatch "x_1@0 = 10" -or $tacText -notmatch "x@1 = 1" -or $tacText -notmatch "x@2 = 20" -or $tacText -notmatch "x@3 = 30" -or $tacText -notmatch "print x@3" -or $tacText -notmatch "print x@2" -or $tacText -notmatch "print x@1" -or $tacText -notmatch "print x_1@0") {
            $ok = $false
        }
    }

    if ($ok) {
        Write-Host "[PASS] $($t.File) - $($t.Desc)" -ForegroundColor Green
        $passed++
    } else {
        Write-Host "[FAIL] $($t.File) - $($t.Desc) (success=$($json.success), stage=$($json.failedStage), exit=$exitCode)" -ForegroundColor Red
        $failed++
    }
}

Write-Host ""
Write-Host "Summary: $passed passed, $failed failed out of $($tests.Count) tests."
if ($failed -gt 0) { exit 1 }
