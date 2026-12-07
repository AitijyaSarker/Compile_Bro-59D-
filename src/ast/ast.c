#include "ast.h"

static ASTNode *ast_alloc(ASTNodeKind kind, int line) {
    ASTNode *n = (ASTNode *)calloc(1, sizeof(ASTNode));
    if (!n) {
        fprintf(stderr, "Fatal: out of memory allocating AST node\n");
        exit(1);
    }
    n->kind = kind;
    n->line = line;
    n->eval_type = TYPE_VOID;
    n->resolved_symbol_id = -1;
    return n;
}

ASTNode *ast_new_program(int line) {
    return ast_alloc(AST_PROGRAM, line);
}

ASTNode *ast_new_block(int line) {
    return ast_alloc(AST_BLOCK, line);
}

void ast_block_add_stmt(ASTNode *block, ASTNode *stmt) {
    if (!block || !stmt) return;
    if (block->stmt_count >= block->stmt_cap) {
        block->stmt_cap = block->stmt_cap ? block->stmt_cap * 2 : 8;
        block->stmts = (ASTNode **)realloc(block->stmts, (size_t)block->stmt_cap * sizeof(ASTNode *));
    }
    block->stmts[block->stmt_count++] = stmt;
}

ASTNode *ast_new_decl(DataType type, const char *name, ASTNode *init_expr, int line) {
    ASTNode *n = ast_alloc(AST_DECL, line);
    n->decl_type = type;
    n->name = cb_strdup(name);
    n->expr = init_expr;
    return n;
}

ASTNode *ast_new_assign(const char *name, ASTNode *expr, int line) {
    ASTNode *n = ast_alloc(AST_ASSIGN, line);
    n->name = cb_strdup(name);
    n->expr = expr;
    return n;
}

ASTNode *ast_new_if(ASTNode *cond, ASTNode *then_branch, ASTNode *else_branch, int line) {
    ASTNode *n = ast_alloc(AST_IF, line);
    n->cond = cond;
    n->then_branch = then_branch;
    n->else_branch = else_branch;
    return n;
}

ASTNode *ast_new_while(ASTNode *cond, ASTNode *body, int line) {
    ASTNode *n = ast_alloc(AST_WHILE, line);
    n->cond = cond;
    n->body = body;
    return n;
}

ASTNode *ast_new_print(ASTNode *expr, int line) {
    ASTNode *n = ast_alloc(AST_PRINT, line);
    n->expr = expr;
    return n;
}

ASTNode *ast_new_binop(const char *op, ASTNode *left, ASTNode *right, int line) {
    ASTNode *n = ast_alloc(AST_BINOP, line);
    n->op = cb_strdup(op);
    n->left = left;
    n->right = right;
    return n;
}

ASTNode *ast_new_unop(const char *op, ASTNode *expr, int line) {
    ASTNode *n = ast_alloc(AST_UNOP, line);
    n->op = cb_strdup(op);
    n->expr = expr;
    return n;
}

ASTNode *ast_new_int(long val, int line) {
    ASTNode *n = ast_alloc(AST_INT_LIT, line);
    n->int_val = val;
    n->eval_type = TYPE_INT;
    return n;
}

ASTNode *ast_new_float(double val, int line) {
    ASTNode *n = ast_alloc(AST_FLOAT_LIT, line);
    n->float_val = val;
    n->eval_type = TYPE_FLOAT;
    return n;
}

ASTNode *ast_new_bool(int val, int line) {
    ASTNode *n = ast_alloc(AST_BOOL_LIT, line);
    n->bool_val = val ? 1 : 0;
    n->eval_type = TYPE_BOOL;
    return n;
}

ASTNode *ast_new_ident(const char *name, int line) {
    ASTNode *n = ast_alloc(AST_IDENT, line);
    n->name = cb_strdup(name);
    return n;
}

static void print_indent(FILE *out, int indent) {
    for (int i = 0; i < indent; i++) {
        fputs("  ", out);
    }
}

void ast_print_text(const ASTNode *node, FILE *out, int indent) {
    if (!node) return;
    print_indent(out, indent);
    switch (node->kind) {
        case AST_PROGRAM:
            fprintf(out, "Program (line %d)\n", node->line);
            for (int i = 0; i < node->stmt_count; i++) {
                ast_print_text(node->stmts[i], out, indent + 1);
            }
            break;
        case AST_BLOCK:
            fprintf(out, "Block (line %d)\n", node->line);
            for (int i = 0; i < node->stmt_count; i++) {
                ast_print_text(node->stmts[i], out, indent + 1);
            }
            break;
        case AST_DECL:
            fprintf(out, "DeclNode: %s %s (line %d)\n",
                    datatype_to_str(node->decl_type), node->name, node->line);
            if (node->expr) {
                ast_print_text(node->expr, out, indent + 1);
            }
            break;
        case AST_ASSIGN:
            fprintf(out, "AssignNode: %s = (line %d)\n", node->name, node->line);
            ast_print_text(node->expr, out, indent + 1);
            break;
        case AST_IF:
            fprintf(out, "IfNode (line %d)\n", node->line);
            print_indent(out, indent + 1);
            fprintf(out, "Condition:\n");
            ast_print_text(node->cond, out, indent + 2);
            print_indent(out, indent + 1);
            fprintf(out, "Then:\n");
            ast_print_text(node->then_branch, out, indent + 2);
            if (node->else_branch) {
                print_indent(out, indent + 1);
                fprintf(out, "Else:\n");
                ast_print_text(node->else_branch, out, indent + 2);
            }
            break;
        case AST_WHILE:
            fprintf(out, "WhileNode (line %d)\n", node->line);
            print_indent(out, indent + 1);
            fprintf(out, "Condition:\n");
            ast_print_text(node->cond, out, indent + 2);
            print_indent(out, indent + 1);
            fprintf(out, "Body:\n");
            ast_print_text(node->body, out, indent + 2);
            break;
        case AST_PRINT:
            fprintf(out, "PrintNode (line %d)\n", node->line);
            ast_print_text(node->expr, out, indent + 1);
            break;
        case AST_BINOP:
            fprintf(out, "BinaryOpNode: '%s' [type=%s] (line %d)\n",
                    node->op, datatype_to_str(node->eval_type), node->line);
            ast_print_text(node->left, out, indent + 1);
            ast_print_text(node->right, out, indent + 1);
            break;
        case AST_UNOP:
            fprintf(out, "UnaryOpNode: '%s' [type=%s] (line %d)\n",
                    node->op, datatype_to_str(node->eval_type), node->line);
            ast_print_text(node->expr, out, indent + 1);
            break;
        case AST_INT_LIT:
            fprintf(out, "IntLiteral: %ld (line %d)\n", node->int_val, node->line);
            break;
        case AST_FLOAT_LIT:
            fprintf(out, "FloatLiteral: %g (line %d)\n", node->float_val, node->line);
            break;
        case AST_BOOL_LIT:
            fprintf(out, "BoolLiteral: %s (line %d)\n", node->bool_val ? "true" : "false", node->line);
            break;
        case AST_IDENT:
            fprintf(out, "Ident: %s [type=%s] (line %d)\n",
                    node->name, datatype_to_str(node->eval_type), node->line);
            break;
    }
}

static const char *kind_to_str(ASTNodeKind k) {
    switch (k) {
        case AST_PROGRAM:   return "Program";
        case AST_BLOCK:     return "Block";
        case AST_DECL:      return "Decl";
        case AST_ASSIGN:    return "Assign";
        case AST_IF:        return "If";
        case AST_WHILE:     return "While";
        case AST_PRINT:     return "Print";
        case AST_BINOP:     return "BinaryOp";
        case AST_UNOP:      return "UnaryOp";
        case AST_INT_LIT:   return "IntLiteral";
        case AST_FLOAT_LIT: return "FloatLiteral";
        case AST_BOOL_LIT:  return "BoolLiteral";
        case AST_IDENT:     return "Ident";
        default:            return "Unknown";
    }
}

void ast_print_json(const ASTNode *node, FILE *out) {
    if (!node) {
        fputs("null", out);
        return;
    }
    fputs("{\"kind\":", out);
    json_print_escaped(out, kind_to_str(node->kind));
    fprintf(out, ",\"line\":%d,\"type\":", node->line);
    json_print_escaped(out, datatype_to_str(node->eval_type));

    if (node->name) {
        fputs(",\"name\":", out);
        json_print_escaped(out, node->name);
    }
    if (node->resolved_symbol_id >= 0) {
        fprintf(out, ",\"symbolId\":%d", node->resolved_symbol_id);
    }
    if (node->op) {
        fputs(",\"op\":", out);
        json_print_escaped(out, node->op);
    }
    if (node->kind == AST_DECL) {
        fputs(",\"declType\":", out);
        json_print_escaped(out, datatype_to_str(node->decl_type));
    } else if (node->kind == AST_INT_LIT) {
        fprintf(out, ",\"value\":%ld", node->int_val);
    } else if (node->kind == AST_FLOAT_LIT) {
        fprintf(out, ",\"value\":%g", node->float_val);
    } else if (node->kind == AST_BOOL_LIT) {
        fprintf(out, ",\"value\":%s", node->bool_val ? "true" : "false");
    }

    if (node->kind == AST_PROGRAM || node->kind == AST_BLOCK) {
        fputs(",\"statements\":[", out);
        for (int i = 0; i < node->stmt_count; i++) {
            if (i > 0) fputc(',', out);
            ast_print_json(node->stmts[i], out);
        }
        fputc(']', out);
    }
    if (node->cond) {
        fputs(",\"cond\":", out);
        ast_print_json(node->cond, out);
    }
    if (node->then_branch) {
        fputs(",\"then\":", out);
        ast_print_json(node->then_branch, out);
    }
    if (node->else_branch) {
        fputs(",\"else\":", out);
        ast_print_json(node->else_branch, out);
    }
    if (node->body) {
        fputs(",\"body\":", out);
        ast_print_json(node->body, out);
    }
    if (node->left) {
        fputs(",\"left\":", out);
        ast_print_json(node->left, out);
    }
    if (node->right) {
        fputs(",\"right\":", out);
        ast_print_json(node->right, out);
    }
    if (node->expr) {
        fputs(",\"expr\":", out);
        ast_print_json(node->expr, out);
    }
    fputc('}', out);
}

void ast_free(ASTNode *node) {
    if (!node) return;
    free(node->name);
    free(node->op);
    ast_free(node->left);
    ast_free(node->right);
    ast_free(node->cond);
    ast_free(node->then_branch);
    ast_free(node->else_branch);
    ast_free(node->body);
    ast_free(node->expr);
    for (int i = 0; i < node->stmt_count; i++) {
        ast_free(node->stmts[i]);
    }
    free(node->stmts);
    free(node);
}
