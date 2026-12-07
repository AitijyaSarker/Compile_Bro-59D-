# CompileBRO

**Compile. Visualize. Learn. Compete.**

CompileBRO is an interactive programming education platform combined with a university **Compiler Construction Lab** project (Metropolitan University, Bangladesh — Department of CSE).

> **Project Status:** Phase 1 (Structure), Phase 2 (Flex/Bison Custom Compiler), Phase 3 (Backend API & Compiler Studio Mode A), and Phase 4 Safe Foundation (Language Registry, Fail-Closed Execution API, and Compiler Studio Mode B UI) are complete. Live multi-language container execution remains disabled until Docker is installed, reviewed, and approved. Learning modules (Visualizer, Game, Contest, Exam) are planned for Phase 5+.

---

## Core Components

1. **Mandatory Custom Compiler (`src/`):**
   - Built with **Flex**, **Bison**, and **C (C11)** per the lab manual specification.
   - Pipeline: `Source Code -> Lexical Analysis -> Syntax Analysis -> AST -> Symbol Table -> Semantic Analysis -> Three Address Code (TAC)`.
2. **CompileBRO Web Platform (`frontend/`, `server/`, `runner/`):**
   - **Compiler Studio:** Mode A (Custom Mini-Language Compiler) & Mode B (Multi-Language Online Compiler for C, C++, Python, Java, JavaScript).
   - **Algorithm Visualizer:** Step-by-step animations for Bubble Sort, Selection Sort, and Merge Sort.
   - **Learning & Assessment:** Game Mode (missions, XP, badges), Contest Arena, Exam Mode, and Progress Tracking.

---

## Repository Structure

```text
CompileBRO/
├── docs/                   # Setup guide, project report, CFG spec, architecture & API docs
├── examples/               # Sample mini-language (.mc) programs
├── src/                    # Mandatory custom compiler (C + Flex + Bison)
│   ├── lexer/              # Flex specification (.l)
│   ├── parser/             # Bison grammar (.y)
│   ├── ast/                # AST nodes and printers
│   ├── symbol_table/       # Scoped symbol table
│   ├── semantic/           # Semantic & type checker
│   └── tac/                # Three Address Code generator
├── tests/                  # Academic compiler tests & expected outputs
├── frontend/               # React + TypeScript + Vite + Monaco Editor (Phase 3+)
├── server/                 # Node.js + Express + SQLite backend (Phase 3+)
├── runner/                 # Multi-language execution adapters & sandbox (Phase 4+)
│   ├── adapters/
│   └── sandbox/
├── Makefile                # Build automation (Windows mingw32-make & Linux make)
├── .gitignore
└── README.md
```

---

## Windows Prerequisites

Verified development toolchain:

- **GCC:** 16.2.0 (`C:\msys64\ucrt64\bin\gcc.exe`)
- **Flex:** 2.6.4 (`C:\msys64\usr\bin\flex.exe`)
- **Bison:** 3.8.2 (`C:\msys64\usr\bin\bison.exe`)
- **Make:** `mingw32-make` (`C:\MinGW\bin\mingw32-make.exe`)
- **Node.js / npm:** v22.12.0 / 10.9.0
- **Python:** 3.13.7
- **Java (JDK):** 24.0.2
- **Git:** 2.47.1

See [docs/SETUP.md](docs/SETUP.md) for detailed Windows setup, PATH configuration, and dual-account GitHub workflow instructions.

---

## Build & Verification Commands (Windows PowerShell)

```powershell
# Display available Makefile targets
mingw32-make help

# Verify GCC, Flex, and Bison are accessible
mingw32-make check-tools

# Build the custom compiler (available in Phase 2+)
mingw32-make all

# Run the custom compiler test suite (available in Phase 2+)
mingw32-make test

# Clean generated build artifacts
mingw32-make clean
```

---

## Running Backend API & Compiler Studio (Phase 3)

### 1. Build the Custom Compiler First
```powershell
mingw32-make all
```

### 2. Start the Backend API (`server/`)
```powershell
cd server
npm install
npm run dev
# Server listens on http://localhost:4000
```

### 3. Start the Frontend (`frontend/`)
In a second PowerShell terminal:
```powershell
cd frontend
npm install
npm run dev
# Vite dev server listens on http://localhost:5173 (proxies /api -> http://localhost:4000)
```

### 4. Run All Tests
```powershell
# Custom compiler C/Flex/Bison suite (17 tests)
mingw32-make test

# Backend API tests (29 tests)
cd server; npm test

# Frontend integration tests (6 tests)
cd frontend; npm test
```

See [docs/API.md](docs/API.md) for endpoint contracts, environment variables, and security limitations.

---

## Team & Contribution Workflow

- Branching strategy:
  - `main` — stable integrated code
  - `frontend` — frontend development
  - `backend` — backend and compiler development
- Commit regularly with clear, descriptive messages (e.g., `Add scope handling to symbol table`).
- Do **not** commit generated Flex/Bison files (`lex.yy.c`, `*.tab.c`), `build/`, `.env` secrets, or `Project Manual/`.
