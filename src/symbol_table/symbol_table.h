#ifndef COMPILEBRO_SYMBOL_TABLE_H
#define COMPILEBRO_SYMBOL_TABLE_H

#include "common.h"

typedef struct SymbolEntry {
    int symbol_id;
    char *name;
    DataType type;
    int scope_id;
    int scope_depth;
    char *scope_label;
    int line_declared;
    int is_active;
    struct SymbolEntry *next_in_scope;
} SymbolEntry;

typedef struct Scope {
    int id;
    int depth;
    char *label;
    struct Scope *parent;
    SymbolEntry *head;
} Scope;

typedef struct {
    Scope *current_scope;
    int next_scope_id;
    int current_depth;

    /* Full history of all declared symbols for reporting/inspection */
    SymbolEntry **all_symbols;
    int symbol_count;
    int symbol_cap;

    /* History of allocated scopes for cleanup */
    Scope **all_scopes;
    int scope_count;
    int scope_cap;
} SymbolTable;

void symtab_init(SymbolTable *st);
void symtab_free(SymbolTable *st);

void symtab_enter_scope(SymbolTable *st, const char *label);
void symtab_exit_scope(SymbolTable *st);

/* Returns 1 on success, 0 on redeclaration in the current scope */
int symtab_insert(SymbolTable *st, const char *name, DataType type, int line, SymbolEntry **out_existing);

/* Lookup in current scope chain */
SymbolEntry *symtab_lookup(const SymbolTable *st, const char *name);

/* Lookup in exited scopes (to distinguish scope violations from undeclared vars) */
SymbolEntry *symtab_lookup_inactive(const SymbolTable *st, const char *name);

void symtab_print_text(const SymbolTable *st, FILE *out);
void symtab_print_json(const SymbolTable *st, FILE *out);

#endif /* COMPILEBRO_SYMBOL_TABLE_H */
