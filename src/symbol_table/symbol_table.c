#include "symbol_table.h"

void symtab_init(SymbolTable *st) {
    memset(st, 0, sizeof(*st));
    st->next_scope_id = 0;
    st->current_depth = -1;
    symtab_enter_scope(st, "global");
}

void symtab_free(SymbolTable *st) {
    for (int i = 0; i < st->symbol_count; i++) {
        free(st->all_symbols[i]->name);
        free(st->all_symbols[i]->scope_label);
        free(st->all_symbols[i]);
    }
    free(st->all_symbols);
    for (int i = 0; i < st->scope_count; i++) {
        free(st->all_scopes[i]->label);
        free(st->all_scopes[i]);
    }
    free(st->all_scopes);
}

void symtab_enter_scope(SymbolTable *st, const char *label) {
    Scope *s = (Scope *)calloc(1, sizeof(Scope));
    if (!s) {
        fprintf(stderr, "Fatal: out of memory allocating scope\n");
        exit(1);
    }
    s->id = st->next_scope_id++;
    st->current_depth++;
    s->depth = st->current_depth;
    s->label = cb_strdup(label ? label : "block");
    s->parent = st->current_scope;
    st->current_scope = s;

    if (st->scope_count >= st->scope_cap) {
        st->scope_cap = st->scope_cap ? st->scope_cap * 2 : 16;
        st->all_scopes = (Scope **)realloc(st->all_scopes, (size_t)st->scope_cap * sizeof(Scope *));
    }
    st->all_scopes[st->scope_count++] = s;
}

void symtab_exit_scope(SymbolTable *st) {
    if (!st->current_scope) return;
    for (SymbolEntry *e = st->current_scope->head; e != NULL; e = e->next_in_scope) {
        e->is_active = 0;
    }
    st->current_scope = st->current_scope->parent;
    st->current_depth--;
}

int symtab_insert(SymbolTable *st, const char *name, DataType type, int line, SymbolEntry **out_existing) {
    if (!st->current_scope) return 0;

    /* Check only the current scope for redeclaration */
    for (SymbolEntry *e = st->current_scope->head; e != NULL; e = e->next_in_scope) {
        if (strcmp(e->name, name) == 0) {
            if (out_existing) *out_existing = e;
            return 0;
        }
    }

    SymbolEntry *entry = (SymbolEntry *)calloc(1, sizeof(SymbolEntry));
    if (!entry) {
        fprintf(stderr, "Fatal: out of memory allocating symbol entry\n");
        exit(1);
    }
    entry->symbol_id = st->symbol_count;
    entry->name = cb_strdup(name);
    entry->type = type;
    entry->scope_id = st->current_scope->id;
    entry->scope_depth = st->current_scope->depth;
    entry->scope_label = cb_strdup(st->current_scope->label);
    entry->line_declared = line;
    entry->is_active = 1;
    entry->next_in_scope = st->current_scope->head;
    st->current_scope->head = entry;

    if (st->symbol_count >= st->symbol_cap) {
        st->symbol_cap = st->symbol_cap ? st->symbol_cap * 2 : 32;
        st->all_symbols = (SymbolEntry **)realloc(st->all_symbols, (size_t)st->symbol_cap * sizeof(SymbolEntry *));
    }
    st->all_symbols[st->symbol_count++] = entry;

    if (out_existing) *out_existing = entry;
    return 1;
}

SymbolEntry *symtab_lookup(const SymbolTable *st, const char *name) {
    for (Scope *s = st->current_scope; s != NULL; s = s->parent) {
        for (SymbolEntry *e = s->head; e != NULL; e = e->next_in_scope) {
            if (strcmp(e->name, name) == 0) {
                return e;
            }
        }
    }
    return NULL;
}

SymbolEntry *symtab_lookup_inactive(const SymbolTable *st, const char *name) {
    for (int i = st->symbol_count - 1; i >= 0; i--) {
        if (!st->all_symbols[i]->is_active && strcmp(st->all_symbols[i]->name, name) == 0) {
            return st->all_symbols[i];
        }
    }
    return NULL;
}

void symtab_print_text(const SymbolTable *st, FILE *out) {
    fprintf(out, "+------------------+--------+----------+----------------+---------------+\n");
    fprintf(out, "| %-16s | %-6s | %-8s | %-14s | %-13s |\n",
            "Name", "Type", "Scope ID", "Scope Name", "Line Declared");
    fprintf(out, "+------------------+--------+----------+----------------+---------------+\n");
    if (st->symbol_count == 0) {
        fprintf(out, "| (empty)                                                                |\n");
    } else {
        for (int i = 0; i < st->symbol_count; i++) {
            const SymbolEntry *e = st->all_symbols[i];
            fprintf(out, "| %-16s | %-6s | %-8d | %-14s | %-13d |\n",
                    e->name, datatype_to_str(e->type), e->scope_id, e->scope_label, e->line_declared);
        }
    }
    fprintf(out, "+------------------+--------+----------+----------------+---------------+\n");
}

void symtab_print_json(const SymbolTable *st, FILE *out) {
    fputc('[', out);
    for (int i = 0; i < st->symbol_count; i++) {
        const SymbolEntry *e = st->all_symbols[i];
        if (i > 0) fputc(',', out);
        fputs("{\"name\":", out);
        json_print_escaped(out, e->name);
        fputs(",\"type\":", out);
        json_print_escaped(out, datatype_to_str(e->type));
        fprintf(out, ",\"scope\":%d,\"scopeDepth\":%d,\"scopeName\":", e->scope_id, e->scope_depth);
        json_print_escaped(out, e->scope_label);
        fprintf(out, ",\"lineDeclared\":%d}", e->line_declared);
    }
    fputc(']', out);
}
