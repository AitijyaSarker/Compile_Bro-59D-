#include "tac.h"
#include <stdarg.h>

void tac_init(TACList *tac) {
    memset(tac, 0, sizeof(*tac));
    tac->temp_counter = 1;
    tac->label_counter = 1;
}

void tac_free(TACList *tac) {
    for (int i = 0; i < tac->count; i++) {
        free(tac->lines[i]);
    }
    free(tac->lines);
}

static void tac_emit(TACList *tac, const char *fmt, ...) {
    char buf[512];
    va_list args;
    va_start(args, fmt);
    vsnprintf(buf, sizeof(buf), fmt, args);
    va_end(args);

    if (tac->count >= tac->cap) {
        tac->cap = tac->cap ? tac->cap * 2 : 32;
        tac->lines = (char **)realloc(tac->lines, (size_t)tac->cap * sizeof(char *));
    }
    tac->lines[tac->count++] = cb_strdup(buf);
}

static char *new_temp(TACList *tac) {
    char buf[32];
    snprintf(buf, sizeof(buf), "t%d", tac->temp_counter++);
    return cb_strdup(buf);
}

static char *new_label(TACList *tac) {
    char buf[32];
    snprintf(buf, sizeof(buf), "L%d", tac->label_counter++);
    return cb_strdup(buf);
}

/*
 * Internal TAC variable naming convention: <source_name>@<symbol_id>
 * Because '@' cannot appear in valid source identifiers, this guarantees
 * zero collisions between shadowed variables, different source names (e.g. x_1
 * vs x in scope 1), and TAC temporaries (t1, t2, ...).
 */
static char *tac_var_name(const char *name, int symbol_id) {
    if (symbol_id < 0) {
        return cb_strdup(name);
    }
    size_t len = strlen(name) + 32;
    char *buf = (char *)malloc(len);
    if (!buf) {
        fprintf(stderr, "Fatal: out of memory formatting TAC variable\n");
        exit(1);
    }
    snprintf(buf, len, "%s@%d", name, symbol_id);
    return buf;
}

static char *gen_expr(const ASTNode *node, TACList *tac) {
    if (!node) return cb_strdup("0");

    switch (node->kind) {
        case AST_INT_LIT: {
            char buf[32];
            snprintf(buf, sizeof(buf), "%ld", node->int_val);
            return cb_strdup(buf);
        }
        case AST_FLOAT_LIT: {
            char buf[64];
            snprintf(buf, sizeof(buf), "%g", node->float_val);
            return cb_strdup(buf);
        }
        case AST_BOOL_LIT:
            return cb_strdup(node->bool_val ? "true" : "false");

        case AST_IDENT:
            return tac_var_name(node->name, node->resolved_symbol_id);

        case AST_UNOP: {
            char *operand = gen_expr(node->expr, tac);
            char *t = new_temp(tac);
            tac_emit(tac, "%s = %s%s", t, node->op, operand);
            free(operand);
            return t;
        }

        case AST_BINOP: {
            char *lhs = gen_expr(node->left, tac);
            char *rhs = gen_expr(node->right, tac);
            char *t = new_temp(tac);
            tac_emit(tac, "%s = %s %s %s", t, lhs, node->op, rhs);
            free(lhs);
            free(rhs);
            return t;
        }

        default:
            return cb_strdup("0");
    }
}

static void gen_stmt(const ASTNode *node, TACList *tac) {
    if (!node) return;

    switch (node->kind) {
        case AST_PROGRAM:
        case AST_BLOCK:
            for (int i = 0; i < node->stmt_count; i++) {
                gen_stmt(node->stmts[i], tac);
            }
            break;

        case AST_DECL:
            if (node->expr) {
                char *var = tac_var_name(node->name, node->resolved_symbol_id);
                char *val = gen_expr(node->expr, tac);
                tac_emit(tac, "%s = %s", var, val);
                free(val);
                free(var);
            }
            break;

        case AST_ASSIGN: {
            char *var = tac_var_name(node->name, node->resolved_symbol_id);
            char *val = gen_expr(node->expr, tac);
            tac_emit(tac, "%s = %s", var, val);
            free(val);
            free(var);
            break;
        }

        case AST_PRINT: {
            char *val = gen_expr(node->expr, tac);
            tac_emit(tac, "print %s", val);
            free(val);
            break;
        }

        case AST_IF: {
            char *cond = gen_expr(node->cond, tac);
            if (node->else_branch) {
                char *l_else = new_label(tac);
                char *l_end = new_label(tac);
                tac_emit(tac, "ifFalse %s goto %s", cond, l_else);
                gen_stmt(node->then_branch, tac);
                tac_emit(tac, "goto %s", l_end);
                tac_emit(tac, "%s:", l_else);
                gen_stmt(node->else_branch, tac);
                tac_emit(tac, "%s:", l_end);
                free(l_else);
                free(l_end);
            } else {
                char *l_end = new_label(tac);
                tac_emit(tac, "ifFalse %s goto %s", cond, l_end);
                gen_stmt(node->then_branch, tac);
                tac_emit(tac, "%s:", l_end);
                free(l_end);
            }
            free(cond);
            break;
        }

        case AST_WHILE: {
            char *l_start = new_label(tac);
            char *l_end = new_label(tac);
            tac_emit(tac, "%s:", l_start);
            char *cond = gen_expr(node->cond, tac);
            tac_emit(tac, "ifFalse %s goto %s", cond, l_end);
            gen_stmt(node->body, tac);
            tac_emit(tac, "goto %s", l_start);
            tac_emit(tac, "%s:", l_end);
            free(cond);
            free(l_start);
            free(l_end);
            break;
        }

        default:
            break;
    }
}

void tac_generate(const ASTNode *root, TACList *tac) {
    if (!root) return;
    gen_stmt(root, tac);
}

void tac_print_text(const TACList *tac, FILE *out) {
    if (tac->count == 0) {
        fprintf(out, "(no TAC instructions generated)\n");
        return;
    }
    for (int i = 0; i < tac->count; i++) {
        fprintf(out, "%s\n", tac->lines[i]);
    }
}

void tac_print_json(const TACList *tac, FILE *out) {
    fputc('[', out);
    for (int i = 0; i < tac->count; i++) {
        if (i > 0) fputc(',', out);
        json_print_escaped(out, tac->lines[i]);
    }
    fputc(']', out);
}
