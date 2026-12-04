#include "semantic.h"
#include <stdarg.h>

static void add_sem_err(CompilerDiagnostics *diag, int line, const char *kind, const char *fmt, ...) {
    char buf[512];
    va_list args;
    va_start(args, fmt);
    vsnprintf(buf, sizeof(buf), fmt, args);
    va_end(args);
    diag_add_error(&diag->semantic_errors, &diag->semantic_error_count, &diag->semantic_error_cap,
                   line, kind, buf);
}

static int is_numeric(DataType t) {
    return t == TYPE_INT || t == TYPE_FLOAT;
}

static int is_assignable(DataType target, DataType value) {
    if (target == TYPE_ERROR || value == TYPE_ERROR) return 1; /* suppress cascading error */
    if (target == value) return 1;
    /* Allow widening int -> float */
    if (target == TYPE_FLOAT && value == TYPE_INT) return 1;
    return 0;
}

static DataType analyze_expr(ASTNode *node, SymbolTable *st, CompilerDiagnostics *diag) {
    if (!node) return TYPE_ERROR;

    switch (node->kind) {
        case AST_INT_LIT:
            node->eval_type = TYPE_INT;
            return TYPE_INT;

        case AST_FLOAT_LIT:
            node->eval_type = TYPE_FLOAT;
            return TYPE_FLOAT;

        case AST_BOOL_LIT:
            node->eval_type = TYPE_BOOL;
            return TYPE_BOOL;

        case AST_IDENT: {
            SymbolEntry *sym = symtab_lookup(st, node->name);
            if (!sym) {
                SymbolEntry *inactive = symtab_lookup_inactive(st, node->name);
                if (inactive) {
                    add_sem_err(diag, node->line, "ScopeViolation",
                                "Scope violation: variable '%s' (declared at line %d in '%s') is not visible outside its block.",
                                node->name, inactive->line_declared, inactive->scope_label);
                } else {
                    add_sem_err(diag, node->line, "UndeclaredVariable",
                                "Undeclared variable '%s' used before declaration.",
                                node->name);
                }
                node->eval_type = TYPE_ERROR;
                return TYPE_ERROR;
            }
            node->eval_type = sym->type;
            node->resolved_symbol_id = sym->symbol_id;
            return sym->type;
        }

        case AST_UNOP: {
            DataType inner = analyze_expr(node->expr, st, diag);
            if (inner == TYPE_ERROR) {
                node->eval_type = TYPE_ERROR;
                return TYPE_ERROR;
            }
            if (strcmp(node->op, "!") == 0) {
                if (inner != TYPE_BOOL) {
                    add_sem_err(diag, node->line, "InvalidExpression",
                                "Logical operator '!' requires a 'bool' operand, got '%s'.",
                                datatype_to_str(inner));
                    node->eval_type = TYPE_ERROR;
                    return TYPE_ERROR;
                }
                node->eval_type = TYPE_BOOL;
                return TYPE_BOOL;
            }
            if (strcmp(node->op, "-") == 0) {
                if (!is_numeric(inner)) {
                    add_sem_err(diag, node->line, "InvalidExpression",
                                "Unary '-' requires a numeric ('int' or 'float') operand, got '%s'.",
                                datatype_to_str(inner));
                    node->eval_type = TYPE_ERROR;
                    return TYPE_ERROR;
                }
                node->eval_type = inner;
                return inner;
            }
            node->eval_type = TYPE_ERROR;
            return TYPE_ERROR;
        }

        case AST_BINOP: {
            DataType lt = analyze_expr(node->left, st, diag);
            DataType rt = analyze_expr(node->right, st, diag);
            if (lt == TYPE_ERROR || rt == TYPE_ERROR) {
                node->eval_type = TYPE_ERROR;
                return TYPE_ERROR;
            }

            const char *op = node->op;

            /* Modulo requires int operands */
            if (strcmp(op, "%") == 0) {
                if (lt != TYPE_INT || rt != TYPE_INT) {
                    add_sem_err(diag, node->line, "InvalidExpression",
                                "Operator '%%' requires 'int' operands, got '%s' and '%s'.",
                                datatype_to_str(lt), datatype_to_str(rt));
                    node->eval_type = TYPE_ERROR;
                    return TYPE_ERROR;
                }
                node->eval_type = TYPE_INT;
                return TYPE_INT;
            }

            /* Arithmetic: +, -, *, / */
            if (strcmp(op, "+") == 0 || strcmp(op, "-") == 0 ||
                strcmp(op, "*") == 0 || strcmp(op, "/") == 0) {
                if (!is_numeric(lt) || !is_numeric(rt)) {
                    add_sem_err(diag, node->line, "InvalidExpression",
                                "Arithmetic operator '%s' cannot be applied to '%s' and '%s'.",
                                op, datatype_to_str(lt), datatype_to_str(rt));
                    node->eval_type = TYPE_ERROR;
                    return TYPE_ERROR;
                }
                node->eval_type = (lt == TYPE_FLOAT || rt == TYPE_FLOAT) ? TYPE_FLOAT : TYPE_INT;
                return node->eval_type;
            }

            /* Relational ordering: <, >, <=, >= */
            if (strcmp(op, "<") == 0 || strcmp(op, ">") == 0 ||
                strcmp(op, "<=") == 0 || strcmp(op, ">=") == 0) {
                if (!is_numeric(lt) || !is_numeric(rt)) {
                    add_sem_err(diag, node->line, "InvalidExpression",
                                "Relational operator '%s' requires numeric operands, got '%s' and '%s'.",
                                op, datatype_to_str(lt), datatype_to_str(rt));
                    node->eval_type = TYPE_ERROR;
                    return TYPE_ERROR;
                }
                node->eval_type = TYPE_BOOL;
                return TYPE_BOOL;
            }

            /* Equality: ==, != */
            if (strcmp(op, "==") == 0 || strcmp(op, "!=") == 0) {
                int compat = (lt == rt) || (is_numeric(lt) && is_numeric(rt));
                if (!compat) {
                    add_sem_err(diag, node->line, "TypeMismatch",
                                "Equality operator '%s' cannot compare incompatible types '%s' and '%s'.",
                                op, datatype_to_str(lt), datatype_to_str(rt));
                    node->eval_type = TYPE_ERROR;
                    return TYPE_ERROR;
                }
                node->eval_type = TYPE_BOOL;
                return TYPE_BOOL;
            }

            /* Logical: &&, || */
            if (strcmp(op, "&&") == 0 || strcmp(op, "||") == 0) {
                if (lt != TYPE_BOOL || rt != TYPE_BOOL) {
                    add_sem_err(diag, node->line, "InvalidExpression",
                                "Logical operator '%s' requires 'bool' operands, got '%s' and '%s'.",
                                op, datatype_to_str(lt), datatype_to_str(rt));
                    node->eval_type = TYPE_ERROR;
                    return TYPE_ERROR;
                }
                node->eval_type = TYPE_BOOL;
                return TYPE_BOOL;
            }

            node->eval_type = TYPE_ERROR;
            return TYPE_ERROR;
        }

        default:
            return TYPE_ERROR;
    }
}

static void analyze_stmt(ASTNode *node, SymbolTable *st, CompilerDiagnostics *diag, const char *block_label) {
    if (!node) return;

    switch (node->kind) {
        case AST_PROGRAM:
            for (int i = 0; i < node->stmt_count; i++) {
                analyze_stmt(node->stmts[i], st, diag, "block");
            }
            break;

        case AST_BLOCK:
            symtab_enter_scope(st, block_label ? block_label : "block");
            for (int i = 0; i < node->stmt_count; i++) {
                analyze_stmt(node->stmts[i], st, diag, "block");
            }
            symtab_exit_scope(st);
            break;

        case AST_DECL: {
            SymbolEntry *existing = NULL;
            if (!symtab_insert(st, node->name, node->decl_type, node->line, &existing)) {
                add_sem_err(diag, node->line, "Redeclaration",
                            "Redeclaration of variable '%s' in the same scope (previously declared at line %d).",
                            node->name, existing->line_declared);
            } else if (existing) {
                node->resolved_symbol_id = existing->symbol_id;
            }
            if (node->expr) {
                DataType rhs = analyze_expr(node->expr, st, diag);
                if (!is_assignable(node->decl_type, rhs)) {
                    add_sem_err(diag, node->line, "TypeMismatch",
                                "Type mismatch in initialization of '%s': cannot assign '%s' to '%s'.",
                                node->name, datatype_to_str(rhs), datatype_to_str(node->decl_type));
                }
            }
            node->eval_type = node->decl_type;
            break;
        }

        case AST_ASSIGN: {
            SymbolEntry *sym = symtab_lookup(st, node->name);
            DataType rhs = analyze_expr(node->expr, st, diag);
            if (!sym) {
                SymbolEntry *inactive = symtab_lookup_inactive(st, node->name);
                if (inactive) {
                    add_sem_err(diag, node->line, "ScopeViolation",
                                "Scope violation: variable '%s' (declared at line %d in '%s') is not visible in this scope.",
                                node->name, inactive->line_declared, inactive->scope_label);
                } else {
                    add_sem_err(diag, node->line, "UndeclaredVariable",
                                "Undeclared variable '%s' in assignment.",
                                node->name);
                }
                node->eval_type = TYPE_ERROR;
            } else {
                if (!is_assignable(sym->type, rhs)) {
                    add_sem_err(diag, node->line, "InvalidAssignment",
                                "Invalid assignment: cannot assign '%s' expression to '%s' variable '%s'.",
                                datatype_to_str(rhs), datatype_to_str(sym->type), node->name);
                }
                node->eval_type = sym->type;
                node->resolved_symbol_id = sym->symbol_id;
            }
            break;
        }

        case AST_IF: {
            DataType cond_t = analyze_expr(node->cond, st, diag);
            if (cond_t != TYPE_ERROR && cond_t != TYPE_BOOL) {
                add_sem_err(diag, node->cond ? node->cond->line : node->line, "TypeMismatch",
                            "Condition in 'if' statement must be 'bool', got '%s'.",
                            datatype_to_str(cond_t));
            }
            if (node->then_branch) {
                if (node->then_branch->kind == AST_BLOCK) {
                    analyze_stmt(node->then_branch, st, diag, "if-then");
                } else {
                    symtab_enter_scope(st, "if-then");
                    analyze_stmt(node->then_branch, st, diag, "if-then");
                    symtab_exit_scope(st);
                }
            }
            if (node->else_branch) {
                if (node->else_branch->kind == AST_BLOCK) {
                    analyze_stmt(node->else_branch, st, diag, "if-else");
                } else {
                    symtab_enter_scope(st, "if-else");
                    analyze_stmt(node->else_branch, st, diag, "if-else");
                    symtab_exit_scope(st);
                }
            }
            break;
        }

        case AST_WHILE: {
            DataType cond_t = analyze_expr(node->cond, st, diag);
            if (cond_t != TYPE_ERROR && cond_t != TYPE_BOOL) {
                add_sem_err(diag, node->cond ? node->cond->line : node->line, "TypeMismatch",
                            "Condition in 'while' loop must be 'bool', got '%s'.",
                            datatype_to_str(cond_t));
            }
            if (node->body) {
                if (node->body->kind == AST_BLOCK) {
                    analyze_stmt(node->body, st, diag, "while");
                } else {
                    symtab_enter_scope(st, "while");
                    analyze_stmt(node->body, st, diag, "while");
                    symtab_exit_scope(st);
                }
            }
            break;
        }

        case AST_PRINT:
            analyze_expr(node->expr, st, diag);
            break;

        default:
            break;
    }
}

void semantic_analyze(ASTNode *root, SymbolTable *st, CompilerDiagnostics *diag) {
    if (!root) return;
    analyze_stmt(root, st, diag, "global");
}
