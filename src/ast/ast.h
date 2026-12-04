#ifndef COMPILEBRO_AST_H
#define COMPILEBRO_AST_H

#include "common.h"

typedef enum {
    AST_PROGRAM,
    AST_BLOCK,
    AST_DECL,
    AST_ASSIGN,
    AST_IF,
    AST_WHILE,
    AST_PRINT,
    AST_BINOP,
    AST_UNOP,
    AST_INT_LIT,
    AST_FLOAT_LIT,
    AST_BOOL_LIT,
    AST_IDENT
} ASTNodeKind;

typedef struct ASTNode ASTNode;

struct ASTNode {
    ASTNodeKind kind;
    int line;
    DataType eval_type;

    /* For declarations, identifiers, operators */
    char *name;
    char *op;
    DataType decl_type;
    int resolved_symbol_id;

    /* Literal values */
    long int_val;
    double float_val;
    int bool_val;

    /* Children */
    ASTNode *left;
    ASTNode *right;
    ASTNode *cond;
    ASTNode *then_branch;
    ASTNode *else_branch;
    ASTNode *body;
    ASTNode *expr;

    /* Statement list for PROGRAM and BLOCK */
    ASTNode **stmts;
    int stmt_count;
    int stmt_cap;
};

ASTNode *ast_new_program(int line);
ASTNode *ast_new_block(int line);
void ast_block_add_stmt(ASTNode *block, ASTNode *stmt);

ASTNode *ast_new_decl(DataType type, const char *name, ASTNode *init_expr, int line);
ASTNode *ast_new_assign(const char *name, ASTNode *expr, int line);
ASTNode *ast_new_if(ASTNode *cond, ASTNode *then_branch, ASTNode *else_branch, int line);
ASTNode *ast_new_while(ASTNode *cond, ASTNode *body, int line);
ASTNode *ast_new_print(ASTNode *expr, int line);
ASTNode *ast_new_binop(const char *op, ASTNode *left, ASTNode *right, int line);
ASTNode *ast_new_unop(const char *op, ASTNode *expr, int line);
ASTNode *ast_new_int(long val, int line);
ASTNode *ast_new_float(double val, int line);
ASTNode *ast_new_bool(int val, int line);
ASTNode *ast_new_ident(const char *name, int line);

void ast_print_text(const ASTNode *node, FILE *out, int indent);
void ast_print_json(const ASTNode *node, FILE *out);
void ast_free(ASTNode *node);

#endif /* COMPILEBRO_AST_H */
