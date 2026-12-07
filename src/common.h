#ifndef COMPILEBRO_COMMON_H
#define COMPILEBRO_COMMON_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef enum {
    TYPE_VOID = 0,
    TYPE_INT,
    TYPE_FLOAT,
    TYPE_BOOL,
    TYPE_ERROR
} DataType;

static inline const char *datatype_to_str(DataType t) {
    switch (t) {
        case TYPE_INT:   return "int";
        case TYPE_FLOAT: return "float";
        case TYPE_BOOL:  return "bool";
        case TYPE_ERROR: return "error";
        default:         return "void";
    }
}

static inline char *cb_strdup(const char *s) {
    if (!s) return NULL;
    size_t len = strlen(s) + 1;
    char *copy = (char *)malloc(len);
    if (copy) {
        memcpy(copy, s, len);
    }
    return copy;
}

typedef struct {
    int line;
    char *type;
    char *lexeme;
} TokenRecord;

typedef struct {
    int line;
    char *kind;
    char *message;
} Diagnostic;

typedef struct {
    TokenRecord *tokens;
    int token_count;
    int token_cap;

    Diagnostic *lex_errors;
    int lex_error_count;
    int lex_error_cap;

    Diagnostic *syntax_errors;
    int syntax_error_count;
    int syntax_error_cap;

    Diagnostic *semantic_errors;
    int semantic_error_count;
    int semantic_error_cap;
} CompilerDiagnostics;

static inline void diag_init(CompilerDiagnostics *d) {
    memset(d, 0, sizeof(*d));
}

static inline void diag_add_token(CompilerDiagnostics *d, int line, const char *type, const char *lexeme) {
    if (d->token_count >= d->token_cap) {
        d->token_cap = d->token_cap ? d->token_cap * 2 : 64;
        d->tokens = (TokenRecord *)realloc(d->tokens, (size_t)d->token_cap * sizeof(TokenRecord));
    }
    d->tokens[d->token_count].line = line;
    d->tokens[d->token_count].type = cb_strdup(type);
    d->tokens[d->token_count].lexeme = cb_strdup(lexeme);
    d->token_count++;
}

static inline void diag_add_error(Diagnostic **arr, int *count, int *cap, int line, const char *kind, const char *msg) {
    if (*count >= *cap) {
        *cap = (*cap) ? (*cap) * 2 : 16;
        *arr = (Diagnostic *)realloc(*arr, (size_t)(*cap) * sizeof(Diagnostic));
    }
    (*arr)[*count].line = line;
    (*arr)[*count].kind = cb_strdup(kind);
    (*arr)[*count].message = cb_strdup(msg);
    (*count)++;
}

static inline void diag_free(CompilerDiagnostics *d) {
    for (int i = 0; i < d->token_count; i++) {
        free(d->tokens[i].type);
        free(d->tokens[i].lexeme);
    }
    free(d->tokens);
    for (int i = 0; i < d->lex_error_count; i++) {
        free(d->lex_errors[i].kind);
        free(d->lex_errors[i].message);
    }
    free(d->lex_errors);
    for (int i = 0; i < d->syntax_error_count; i++) {
        free(d->syntax_errors[i].kind);
        free(d->syntax_errors[i].message);
    }
    free(d->syntax_errors);
    for (int i = 0; i < d->semantic_error_count; i++) {
        free(d->semantic_errors[i].kind);
        free(d->semantic_errors[i].message);
    }
    free(d->semantic_errors);
}

static inline void json_print_escaped(FILE *out, const char *s) {
    fputc('"', out);
    if (s) {
        for (const char *p = s; *p; p++) {
            unsigned char c = (unsigned char)*p;
            switch (c) {
                case '"':  fputs("\\\"", out); break;
                case '\\': fputs("\\\\", out); break;
                case '\b': fputs("\\b", out); break;
                case '\f': fputs("\\f", out); break;
                case '\n': fputs("\\n", out); break;
                case '\r': fputs("\\r", out); break;
                case '\t': fputs("\\t", out); break;
                default:
                    if (c < 0x20) {
                        fprintf(out, "\\u%04x", c);
                    } else {
                        fputc(c, out);
                    }
            }
        }
    }
    fputc('"', out);
}

#endif /* COMPILEBRO_COMMON_H */
