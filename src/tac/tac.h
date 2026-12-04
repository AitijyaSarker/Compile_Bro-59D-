#ifndef COMPILEBRO_TAC_H
#define COMPILEBRO_TAC_H

#include "ast/ast.h"

typedef struct {
    char **lines;
    int count;
    int cap;
    int temp_counter;
    int label_counter;
} TACList;

void tac_init(TACList *tac);
void tac_free(TACList *tac);
void tac_generate(const ASTNode *root, TACList *tac);
void tac_print_text(const TACList *tac, FILE *out);
void tac_print_json(const TACList *tac, FILE *out);

#endif /* COMPILEBRO_TAC_H */
