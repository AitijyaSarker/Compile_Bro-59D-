%code requires {
#include "common.h"
#include "ast/ast.h"
}

%{
#include <stdio.h>
#include <stdlib.h>
#include "common.h"
#include "ast/ast.h"

extern int yylex(void);
extern int yylineno;
void yyerror(const char *s);

extern CompilerDiagnostics g_diag;
extern ASTNode *g_ast_root;
%}

%define parse.error verbose

%union {
    long int_val;
    double float_val;
    int bool_val;
    char *str_val;
    DataType data_type;
    ASTNode *node;
}

%token TOK_INT TOK_FLOAT TOK_BOOL
%token TOK_IF TOK_ELSE TOK_WHILE TOK_PRINT
%token <bool_val> TOK_BOOL_LIT
%token <int_val> TOK_INT_LIT
%token <float_val> TOK_FLOAT_LIT
%token <str_val> TOK_ID

%token TOK_LE TOK_GE TOK_EQ TOK_NE
%token TOK_AND TOK_OR
%token TOK_INVALID

%type <data_type> type
%type <node> program stmt_list stmt block block_stmt_list expr

%nonassoc LOWER_THAN_ELSE
%nonassoc TOK_ELSE

%left TOK_OR
%left TOK_AND
%left TOK_EQ TOK_NE
%left '<' '>' TOK_LE TOK_GE
%left '+' '-'
%left '*' '/' '%'
%right UMINUS '!'

%%

program
    : stmt_list {
        g_ast_root = $1;
        $$ = $1;
    }
    ;

stmt_list
    : /* empty */ {
        $$ = ast_new_program(1);
    }
    | stmt_list stmt {
        if ($2) ast_block_add_stmt($1, $2);
        $$ = $1;
    }
    ;

block_stmt_list
    : /* empty */ {
        $$ = ast_new_block(yylineno);
    }
    | block_stmt_list stmt {
        if ($2) ast_block_add_stmt($1, $2);
        $$ = $1;
    }
    ;

type
    : TOK_INT   { $$ = TYPE_INT; }
    | TOK_FLOAT { $$ = TYPE_FLOAT; }
    | TOK_BOOL  { $$ = TYPE_BOOL; }
    ;

stmt
    : type TOK_ID ';' {
        $$ = ast_new_decl($1, $2, NULL, yylineno);
        free($2);
    }
    | type TOK_ID '=' expr ';' {
        $$ = ast_new_decl($1, $2, $4, yylineno);
        free($2);
    }
    | TOK_ID '=' expr ';' {
        $$ = ast_new_assign($1, $3, yylineno);
        free($1);
    }
    | TOK_IF '(' expr ')' stmt %prec LOWER_THAN_ELSE {
        $$ = ast_new_if($3, $5, NULL, $3 ? $3->line : yylineno);
    }
    | TOK_IF '(' expr ')' stmt TOK_ELSE stmt {
        $$ = ast_new_if($3, $5, $7, $3 ? $3->line : yylineno);
    }
    | TOK_WHILE '(' expr ')' stmt {
        $$ = ast_new_while($3, $5, $3 ? $3->line : yylineno);
    }
    | TOK_PRINT expr ';' {
        $$ = ast_new_print($2, $2 ? $2->line : yylineno);
    }
    | block {
        $$ = $1;
    }
    | error ';' {
        yyerrok;
        $$ = NULL;
    }
    ;

block
    : '{' block_stmt_list '}' {
        $$ = $2;
    }
    ;

expr
    : expr '+' expr    { $$ = ast_new_binop("+", $1, $3, $1->line); }
    | expr '-' expr    { $$ = ast_new_binop("-", $1, $3, $1->line); }
    | expr '*' expr    { $$ = ast_new_binop("*", $1, $3, $1->line); }
    | expr '/' expr    { $$ = ast_new_binop("/", $1, $3, $1->line); }
    | expr '%' expr    { $$ = ast_new_binop("%", $1, $3, $1->line); }
    | expr '<' expr    { $$ = ast_new_binop("<", $1, $3, $1->line); }
    | expr '>' expr    { $$ = ast_new_binop(">", $1, $3, $1->line); }
    | expr TOK_LE expr { $$ = ast_new_binop("<=", $1, $3, $1->line); }
    | expr TOK_GE expr { $$ = ast_new_binop(">=", $1, $3, $1->line); }
    | expr TOK_EQ expr { $$ = ast_new_binop("==", $1, $3, $1->line); }
    | expr TOK_NE expr { $$ = ast_new_binop("!=", $1, $3, $1->line); }
    | expr TOK_AND expr { $$ = ast_new_binop("&&", $1, $3, $1->line); }
    | expr TOK_OR expr  { $$ = ast_new_binop("||", $1, $3, $1->line); }
    | '!' expr          { $$ = ast_new_unop("!", $2, $2->line); }
    | '-' expr %prec UMINUS { $$ = ast_new_unop("-", $2, $2->line); }
    | '(' expr ')'      { $$ = $2; }
    | TOK_INT_LIT       { $$ = ast_new_int($1, yylineno); }
    | TOK_FLOAT_LIT     { $$ = ast_new_float($1, yylineno); }
    | TOK_BOOL_LIT      { $$ = ast_new_bool($1, yylineno); }
    | TOK_ID            { $$ = ast_new_ident($1, yylineno); free($1); }
    ;

%%

void yyerror(const char *s) {
    diag_add_error(&g_diag.syntax_errors, &g_diag.syntax_error_count,
                   &g_diag.syntax_error_cap, yylineno, "SyntaxError", s);
}
