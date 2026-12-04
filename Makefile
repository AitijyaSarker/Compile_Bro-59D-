# CompileBRO Custom Compiler Makefile
# Compatible with Windows (mingw32-make) and Linux/MSYS2 (make)

CC      := gcc
FLEX    := flex
BISON   := bison
CFLAGS  := -Wall -Wextra -std=c11 -Isrc

BUILD_DIR := build

ifeq ($(OS),Windows_NT)
	SHELL   := cmd.exe
	EXE     := .exe
	MKDIR_B := if not exist $(BUILD_DIR) mkdir $(BUILD_DIR)
	RM_B    := if exist $(BUILD_DIR) rmdir /S /Q $(BUILD_DIR)
	DEL_GEN := if exist src\lexer\lex.yy.c del /Q src\lexer\lex.yy.c & if exist src\parser\parser.tab.c del /Q src\parser\parser.tab.c & if exist src\parser\parser.tab.h del /Q src\parser\parser.tab.h & if exist src\parser\parser.output del /Q src\parser\parser.output
	SEP     := ^&
else
	EXE     :=
	MKDIR_B := mkdir -p $(BUILD_DIR)
	RM_B    := rm -rf $(BUILD_DIR)
	DEL_GEN := rm -f src/lexer/lex.yy.c src/parser/parser.tab.c src/parser/parser.tab.h src/parser/parser.output
endif

TARGET := $(BUILD_DIR)/compilebro_cc$(EXE)

LEX_SRC   := src/lexer/lexer.l
YACC_SRC  := src/parser/parser.y
LEX_GEN   := src/lexer/lex.yy.c
YACC_GEN  := src/parser/parser.tab.c
YACC_HDR  := src/parser/parser.tab.h

C_SRCS := \
	src/main.c \
	src/ast/ast.c \
	src/symbol_table/symbol_table.c \
	src/semantic/semantic.c \
	src/tac/tac.c

.PHONY: all clean test help check-tools

all: $(TARGET)

$(BUILD_DIR):
	$(MKDIR_B)

$(YACC_GEN) $(YACC_HDR): $(YACC_SRC)
	$(BISON) -d -v -o $(YACC_GEN) $(YACC_SRC)

$(LEX_GEN): $(LEX_SRC) $(YACC_HDR)
	$(FLEX) -o $(LEX_GEN) $(LEX_SRC)

$(TARGET): $(BUILD_DIR) $(YACC_GEN) $(LEX_GEN) $(C_SRCS)
	$(CC) $(CFLAGS) -o $(TARGET) $(YACC_GEN) $(LEX_GEN) $(C_SRCS)

test: $(TARGET)
	@echo Running custom compiler test suite...
ifeq ($(OS),Windows_NT)
	powershell -ExecutionPolicy Bypass -File tests/run_tests.ps1
else
	bash tests/run_tests.sh
endif

check-tools:
	@$(CC) --version
	@$(FLEX) --version
	@$(BISON) --version

clean:
	$(RM_B)
	$(DEL_GEN)

help:
	@echo CompileBRO Custom Compiler Build Targets:
	@echo   mingw32-make all          - Build custom compiler (Phase 2+)
	@echo   mingw32-make test         - Run academic compiler test suite (Phase 2+)
	@echo   mingw32-make check-tools  - Verify gcc, flex, and bison availability
	@echo   mingw32-make clean        - Remove build artifacts and generated C files
