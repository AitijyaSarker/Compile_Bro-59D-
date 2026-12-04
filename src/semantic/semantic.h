#ifndef COMPILEBRO_SEMANTIC_H
#define COMPILEBRO_SEMANTIC_H

#include "ast/ast.h"
#include "symbol_table/symbol_table.h"

void semantic_analyze(ASTNode *root, SymbolTable *st, CompilerDiagnostics *diag);

#endif /* COMPILEBRO_SEMANTIC_H */
