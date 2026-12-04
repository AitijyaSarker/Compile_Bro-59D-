#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "common.h"
#include "ast/ast.h"
#include "symbol_table/symbol_table.h"
#include "semantic/semantic.h"
#include "tac/tac.h"

extern int yyparse(void);
extern FILE *yyin;

CompilerDiagnostics g_diag;
ASTNode *g_ast_root = NULL;

static void print_usage(const char *prog) {
    fprintf(stderr, "Usage: %s [--json] <source-file | ->\n", prog);
}

static void print_json_output(const CompilerDiagnostics *diag, const ASTNode *ast,
                              const SymbolTable *st, const TACList *tac,
                              const char *failed_stage, int success) {
    fputs("{\n", stdout);
    fprintf(stdout, "  \"success\": %s,\n", success ? "true" : "false");
    fputs("  \"failedStage\": ", stdout);
    if (failed_stage) json_print_escaped(stdout, failed_stage);
    else fputs("null", stdout);
    fputs(",\n", stdout);

    /* Tokens */
    fputs("  \"tokens\": [", stdout);
    for (int i = 0; i < diag->token_count; i++) {
        if (i > 0) fputc(',', stdout);
        fprintf(stdout, "{\"line\":%d,\"type\":", diag->tokens[i].line);
        json_print_escaped(stdout, diag->tokens[i].type);
        fputs(",\"lexeme\":", stdout);
        json_print_escaped(stdout, diag->tokens[i].lexeme);
        fputc('}', stdout);
    }
    fputs("],\n", stdout);

    /* Lexical Errors */
    fputs("  \"lexicalErrors\": [", stdout);
    for (int i = 0; i < diag->lex_error_count; i++) {
        if (i > 0) fputc(',', stdout);
        fprintf(stdout, "{\"line\":%d,\"kind\":", diag->lex_errors[i].line);
        json_print_escaped(stdout, diag->lex_errors[i].kind);
        fputs(",\"message\":", stdout);
        json_print_escaped(stdout, diag->lex_errors[i].message);
        fputc('}', stdout);
    }
    fputs("],\n", stdout);

    /* Parser Status */
    fprintf(stdout, "  \"parserStatus\": {\"valid\": %s, \"errors\": [",
            (diag->lex_error_count == 0 && diag->syntax_error_count == 0) ? "true" : "false");
    for (int i = 0; i < diag->syntax_error_count; i++) {
        if (i > 0) fputc(',', stdout);
        fprintf(stdout, "{\"line\":%d,\"message\":", diag->syntax_errors[i].line);
        json_print_escaped(stdout, diag->syntax_errors[i].message);
        fputc('}', stdout);
    }
    fputs("]},\n", stdout);

    /* AST */
    fputs("  \"ast\": ", stdout);
    if (ast && diag->lex_error_count == 0 && diag->syntax_error_count == 0) {
        ast_print_json(ast, stdout);
    } else {
        fputs("null", stdout);
    }
    fputs(",\n", stdout);

    /* Symbol Table */
    fputs("  \"symbolTable\": ", stdout);
    if (st && diag->lex_error_count == 0 && diag->syntax_error_count == 0) {
        symtab_print_json(st, stdout);
    } else {
        fputs("[]", stdout);
    }
    fputs(",\n", stdout);

    /* Semantic Diagnostics */
    fputs("  \"semanticDiagnostics\": [", stdout);
    for (int i = 0; i < diag->semantic_error_count; i++) {
        if (i > 0) fputc(',', stdout);
        fprintf(stdout, "{\"line\":%d,\"kind\":", diag->semantic_errors[i].line);
        json_print_escaped(stdout, diag->semantic_errors[i].kind);
        fputs(",\"message\":", stdout);
        json_print_escaped(stdout, diag->semantic_errors[i].message);
        fputc('}', stdout);
    }
    fputs("],\n", stdout);

    /* TAC */
    fputs("  \"tac\": ", stdout);
    if (success && tac) {
        tac_print_json(tac, stdout);
    } else {
        fputs("[]", stdout);
    }
    fputs("\n}\n", stdout);
}

static void print_text_output(const CompilerDiagnostics *diag, const ASTNode *ast,
                              const SymbolTable *st, const TACList *tac,
                              const char *failed_stage, int success) {
    printf("=== 1. LEXICAL ANALYSIS (TOKENS) ===\n");
    if (diag->token_count == 0) {
        printf("(no tokens)\n");
    } else {
        for (int i = 0; i < diag->token_count; i++) {
            printf("  Line %-3d | %-14s | %s\n",
                   diag->tokens[i].line, diag->tokens[i].type, diag->tokens[i].lexeme);
        }
    }
    if (diag->lex_error_count > 0) {
        printf("\n[LEXICAL ERRORS]\n");
        for (int i = 0; i < diag->lex_error_count; i++) {
            printf("  Line %d: %s\n", diag->lex_errors[i].line, diag->lex_errors[i].message);
        }
        printf("\nCompilation halted at stage: %s\n", failed_stage);
        return;
    }

    printf("\n=== 2. SYNTAX ANALYSIS ===\n");
    if (diag->syntax_error_count > 0) {
        printf("[SYNTAX ERRORS]\n");
        for (int i = 0; i < diag->syntax_error_count; i++) {
            printf("  Line %d: %s\n", diag->syntax_errors[i].line, diag->syntax_errors[i].message);
        }
        printf("\nCompilation halted at stage: %s\n", failed_stage);
        return;
    }
    printf("  Syntax check passed (0 errors).\n");

    printf("\n=== 3. ABSTRACT SYNTAX TREE (AST) ===\n");
    ast_print_text(ast, stdout, 0);

    printf("\n=== 4. SYMBOL TABLE ===\n");
    symtab_print_text(st, stdout);

    printf("\n=== 5. SEMANTIC ANALYSIS ===\n");
    if (diag->semantic_error_count > 0) {
        printf("[SEMANTIC ERRORS]\n");
        for (int i = 0; i < diag->semantic_error_count; i++) {
            printf("  Line %d [%s]: %s\n",
                   diag->semantic_errors[i].line,
                   diag->semantic_errors[i].kind,
                   diag->semantic_errors[i].message);
        }
        printf("\nCompilation halted at stage: %s\n", failed_stage);
        return;
    }
    printf("  Semantic check passed (0 errors).\n");

    printf("\n=== 6. THREE ADDRESS CODE (TAC) ===\n");
    tac_print_text(tac, stdout);

    printf("\nCompilation succeeded: %s\n", success ? "YES" : "NO");
}

int main(int argc, char **argv) {
    int json_mode = 0;
    const char *input_path = NULL;

    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--json") == 0) {
            json_mode = 1;
        } else if (!input_path) {
            input_path = argv[i];
        } else {
            print_usage(argv[0]);
            return 2;
        }
    }

    if (!input_path) {
        print_usage(argv[0]);
        return 2;
    }

    if (strcmp(input_path, "-") == 0) {
        yyin = stdin;
    } else {
        yyin = fopen(input_path, "r");
        if (!yyin) {
            fprintf(stderr, "Error: cannot open source file '%s'\n", input_path);
            return 2;
        }
    }

    diag_init(&g_diag);
    g_ast_root = NULL;

    SymbolTable st;
    symtab_init(&st);

    TACList tac;
    tac_init(&tac);

    yyparse();

    if (yyin && yyin != stdin) {
        fclose(yyin);
    }

    const char *failed_stage = NULL;
    int success = 0;

    if (g_diag.lex_error_count > 0) {
        failed_stage = "lexical";
    } else if (g_diag.syntax_error_count > 0) {
        failed_stage = "syntax";
    } else if (!g_ast_root) {
        failed_stage = "syntax";
    } else {
        semantic_analyze(g_ast_root, &st, &g_diag);
        if (g_diag.semantic_error_count > 0) {
            failed_stage = "semantic";
        } else {
            tac_generate(g_ast_root, &tac);
            success = 1;
        }
    }

    if (json_mode) {
        print_json_output(&g_diag, g_ast_root, &st, &tac, failed_stage, success);
    } else {
        print_text_output(&g_diag, g_ast_root, &st, &tac, failed_stage, success);
    }

    tac_free(&tac);
    symtab_free(&st);
    ast_free(g_ast_root);
    diag_free(&g_diag);

    return success ? 0 : 1;
}
