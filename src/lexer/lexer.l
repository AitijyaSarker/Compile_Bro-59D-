%option yylineno noyywrap noinput nounput

%{
#include <stdio.h>
#include <stdlib.h>
#include "common.h"
#include "parser/parser.tab.h"

extern CompilerDiagnostics g_diag;
static int comment_start_line = 1;
%}

%x COMMENT

DIGIT      [0-9]
LETTER     [a-zA-Z_]
IDENT      {LETTER}({LETTER}|{DIGIT})*
INT_LIT    {DIGIT}+
FLOAT_LIT  {DIGIT}+\.{DIGIT}+

%%

[ \t\r\n]+              { /* Discard whitespace; yylineno tracks \n automatically */ }
"//".*                  { /* Discard single-line comment */ }

"/*"                    { comment_start_line = yylineno; BEGIN(COMMENT); }
<COMMENT>"*/"           { BEGIN(INITIAL); }
<COMMENT>\n             { /* yylineno incremented */ }
<COMMENT>.              { /* Discard block comment content */ }
<COMMENT><<EOF>>        {
                            diag_add_error(&g_diag.lex_errors, &g_diag.lex_error_count,
                                           &g_diag.lex_error_cap, comment_start_line,
                                           "LexicalError", "Unterminated block comment");
                            BEGIN(INITIAL);
                            yyterminate();
                        }

"int"                   { diag_add_token(&g_diag, yylineno, "KEYWORD", yytext); return TOK_INT; }
"float"                 { diag_add_token(&g_diag, yylineno, "KEYWORD", yytext); return TOK_FLOAT; }
"bool"                  { diag_add_token(&g_diag, yylineno, "KEYWORD", yytext); return TOK_BOOL; }
"if"                    { diag_add_token(&g_diag, yylineno, "KEYWORD", yytext); return TOK_IF; }
"else"                  { diag_add_token(&g_diag, yylineno, "KEYWORD", yytext); return TOK_ELSE; }
"while"                 { diag_add_token(&g_diag, yylineno, "KEYWORD", yytext); return TOK_WHILE; }
"print"                 { diag_add_token(&g_diag, yylineno, "KEYWORD", yytext); return TOK_PRINT; }
"true"                  { diag_add_token(&g_diag, yylineno, "BOOL_LITERAL", yytext); yylval.bool_val = 1; return TOK_BOOL_LIT; }
"false"                 { diag_add_token(&g_diag, yylineno, "BOOL_LITERAL", yytext); yylval.bool_val = 0; return TOK_BOOL_LIT; }

{FLOAT_LIT}             { diag_add_token(&g_diag, yylineno, "FLOAT_LITERAL", yytext); yylval.float_val = strtod(yytext, NULL); return TOK_FLOAT_LIT; }
{INT_LIT}               { diag_add_token(&g_diag, yylineno, "INT_LITERAL", yytext); yylval.int_val = strtol(yytext, NULL, 10); return TOK_INT_LIT; }
{IDENT}                 { diag_add_token(&g_diag, yylineno, "IDENTIFIER", yytext); yylval.str_val = cb_strdup(yytext); return TOK_ID; }

"<="                    { diag_add_token(&g_diag, yylineno, "REL_OP", yytext); return TOK_LE; }
">="                    { diag_add_token(&g_diag, yylineno, "REL_OP", yytext); return TOK_GE; }
"=="                    { diag_add_token(&g_diag, yylineno, "REL_OP", yytext); return TOK_EQ; }
"!="                    { diag_add_token(&g_diag, yylineno, "REL_OP", yytext); return TOK_NE; }
"&&"                    { diag_add_token(&g_diag, yylineno, "LOG_OP", yytext); return TOK_AND; }
"||"                    { diag_add_token(&g_diag, yylineno, "LOG_OP", yytext); return TOK_OR; }

"<"                     { diag_add_token(&g_diag, yylineno, "REL_OP", yytext); return '<'; }
">"                     { diag_add_token(&g_diag, yylineno, "REL_OP", yytext); return '>'; }
"!"                     { diag_add_token(&g_diag, yylineno, "LOG_OP", yytext); return '!'; }

"+"                     { diag_add_token(&g_diag, yylineno, "ARITH_OP", yytext); return '+'; }
"-"                     { diag_add_token(&g_diag, yylineno, "ARITH_OP", yytext); return '-'; }
"*"                     { diag_add_token(&g_diag, yylineno, "ARITH_OP", yytext); return '*'; }
"/"                     { diag_add_token(&g_diag, yylineno, "ARITH_OP", yytext); return '/'; }
"%"                     { diag_add_token(&g_diag, yylineno, "ARITH_OP", yytext); return '%'; }
"="                     { diag_add_token(&g_diag, yylineno, "ASSIGN_OP", yytext); return '='; }

"{"                     { diag_add_token(&g_diag, yylineno, "DELIM", yytext); return '{'; }
"}"                     { diag_add_token(&g_diag, yylineno, "DELIM", yytext); return '}'; }
"("                     { diag_add_token(&g_diag, yylineno, "DELIM", yytext); return '('; }
")"                     { diag_add_token(&g_diag, yylineno, "DELIM", yytext); return ')'; }
";"                     { diag_add_token(&g_diag, yylineno, "DELIM", yytext); return ';'; }

.                       {
                            char msg[128];
                            snprintf(msg, sizeof(msg), "Invalid token '%s'", yytext);
                            diag_add_error(&g_diag.lex_errors, &g_diag.lex_error_count,
                                           &g_diag.lex_error_cap, yylineno, "LexicalError", msg);
                            return TOK_INVALID;
                        }

%%
