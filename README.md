# CompileBRO

**Compile. Visualize. Learn. Compete.**

CompileBRO is an interactive developer education platform and university **Compiler Construction Lab** project (**Metropolitan University, Bangladesh — Department of Computer Science and Engineering**). It pairs a complete Flex/Bison/C custom mini-language compiler with a modern web IDE, live AST execution tracer, multi-language Judge0 cloud sandbox, algorithm visualizer, and gamified learning challenges.

---

## Team Members

| Name | Role & Contributions |
| :--- | :--- |
| **Aitijya Sarker Atibo** | Custom Flex/Bison/C Compiler (`src/`), Compiler Test Suite (`tests/`), Backend API & Mode A Compiler Studio (`server/`, `frontend/`), Fail-Closed Sandbox Architecture (`runner/`), Live Code Execution & Algorithm Visualizer (`frontend/`) |
| **Tanmoy Paul** | Gamified Learning & Game Mode (`frontend/src/game/`, `frontend/src/components/game/`), UI/UX Redesign, Dark/Light Theme System, Brand Logo & Launch Experience, Judge0-Compatible Mode B Remote Execution Integration (`runner/`, `server/`, `frontend/`) |

---

## Project Overview

CompileBRO bridges formal compiler theory and hands-on programming education inside one unified workspace:

1. **Mode A — Custom Mini-Language Compiler (`src/`):** Implements the complete 6-stage front-end pipeline specified in the lab manual (`Source -> Flex Lexer -> Bison Parser -> AST -> Scoped Symbol Table -> Semantic Analyzer -> Three-Address Code (TAC)`) with real-time live analysis and step-by-step AST execution playback.
2. **Mode B — Multi-Language Cloud Studio (`runner/`, `server/`):** Supports 13 programming languages (`C`, `C++`, `Python`, `Java`, `JavaScript`, `Go`, `Rust`, `TypeScript`, `PHP`, `C#`, `Ruby`, `Kotlin`, `Swift`) via a backend-isolated Judge0-compatible remote execution API or verified Docker container sandbox (fail-closed by default when unconfigured).
3. **Algorithm Visualizer (`frontend/src/algorithms/`):** Interactive step-by-step visualization and complexity learning catalog for 7 sorting and searching algorithms (Bubble, Selection, Insertion, Merge, Quick Sort; Linear and Binary Search).
4. **Game Mode (`frontend/src/game/`):** Gamified algorithm and complexity challenges across Beginner, Intermediate, and Advanced tiers with XP, Gems, Levels, Daily Challenges, contextual hints, and achievement badges persisted in `localStorage`.

---

## Features & Screenshots

### 1. Compiler Studio (Mode A)
![Compiler Studio Mode A](docs/screenshots/01-compiler-studio-mode-a.png)  
Split-pane Monaco editor with example presets, live line/character counters, backend health status, and the 8-tab Compiler Pipeline Inspector.

### 2. Lexical Analysis and Tokens
![Lexical Analysis and Tokens](docs/screenshots/02-lexical-tokens.png)  
Displays the complete Flex token stream (keywords, identifiers, literals, operators, delimiters) with line numbers and lexical error diagnostics.

### 3. Parser and AST Visualization
![Parser and AST Visualization](docs/screenshots/03-parser-ast.png)  
Renders the hierarchical Abstract Syntax Tree constructed by Bison with expandable nodes and syntax error recovery diagnostics.

### 4. Symbol Table and Semantic Analysis
![Symbol Table and Semantic Analysis](docs/screenshots/04-symbol-table-semantic.png)  
Inspects scoped symbol entries (`symbolId`, name, type, scope level, declaration line) alongside semantic validation results (undeclared variables, redeclarations, scope violations, type mismatches).

### 5. Three-Address Code (TAC) Generation
![Three-Address Code Generation](docs/screenshots/05-tac-output.png)  
Outputs linear Three-Address Code with operator precedence, temporary variables, conditional/unconditional jump labels, and one-click copy.

### 6. Live Code Execution
![Live Code Execution](docs/screenshots/06-live-code-execution.png)  
Interactive AST interpreter (`Live Preview`) showing step-by-step statement execution, expression evaluation breakdowns, and `symbolId`-tracked Variable Watch across nested scopes.

### 7. Multi-Language Studio (Mode B) with Judge0
![Multi-Language Studio Mode B](docs/screenshots/07-mode-b-judge0.png)  
Unified Execution Inspector (`Output`, `Compiler`, `Input (stdin)`) supporting 13 languages through a secure backend Judge0-compatible API (`server/.env`).

### 8. Algorithm Visualizer
![Algorithm Visualizer](docs/screenshots/08-algorithm-visualizer.png)  
Animated array bar visualization with comparison/swap/write counters, speed controls, pseudocode line synchronization, and an integrated algorithm learning panel.

### 9. Game Mode and Challenges
![Game Mode and Challenges](docs/screenshots/09-game-mode.png)  
Interactive challenge dashboard featuring Level progress, XP, Gems, Daily Streak, Daily Challenge spotlight, difficulty filters, contextual hints, and achievement badges.

---

## Technology Stack

- **Custom Compiler (`src/`):** C (C11), Flex (`2.6.4`), Bison (`3.8.2`), GCC, GNU Make / `mingw32-make`
- **Frontend (`frontend/`):** React 18, TypeScript, Vite 5, Tailwind CSS, Monaco Editor (`@monaco-editor/react`), Lucide Icons, Vitest + React Testing Library
- **Backend & Runner (`server/`, `runner/`):** Node.js (v22+), Express, TypeScript (`tsx`), Judge0-compatible REST driver, Docker sandbox driver, Vitest + Supertest

---

## Project Structure

```text
CompileBRO/
├── docs/                       # API docs, Windows setup guide, and screenshots
│   └── screenshots/            # Application screenshots referenced in README
├── examples/                   # Sample mini-language (.mc) programs
├── src/                        # Mandatory custom compiler (C11 + Flex + Bison)
│   ├── lexer/                  # Flex specification (lexer.l)
│   ├── parser/                 # Bison grammar & error recovery (parser.y)
│   ├── ast/                    # AST nodes, JSON emitter, and printers
│   ├── symbol_table/           # Scoped symbol table with shadowing support
│   ├── semantic/               # Type & scope checker
│   └── tac/                    # Three-Address Code generator
├── tests/                      # 17 compiler validation programs & expected outputs
├── server/                     # Express API backend (Mode A + Mode B endpoints)
├── runner/                     # Multi-language adapters, Judge0 & Docker sandboxes
├── frontend/                   # React + Vite + Monaco web platform
├── Makefile                    # Build & test automation (Windows & Linux)
└── README.md
```

---

## Windows Setup & Configuration

### Prerequisites
- **GCC / Flex / Bison** (MSYS2 UCRT64 + `mingw32-make`)
- **Node.js** `v22+` and **npm** `10+`
- **Git**

See [docs/SETUP.md](docs/SETUP.md) for detailed Windows PATH setup, and [docs/API.md](docs/API.md) for API endpoint contracts.

### Academic Deliverables
- **Project Report:** [docs/PROJECT_REPORT.md](docs/PROJECT_REPORT.md) | [docs/PROJECT_REPORT.pdf](docs/PROJECT_REPORT.pdf)
- **Presentation Slides:** [docs/PROJECT_PRESENTATION.pptx](docs/PROJECT_PRESENTATION.pptx) | [docs/PROJECT_PRESENTATION.pdf](docs/PROJECT_PRESENTATION.pdf)

### Backend Environment (`server/.env`)
For Mode B remote execution, copy [server/.env.example](server/.env.example) to `server/.env` and add your backend-only key:

```env
EXECUTION_PROVIDER=judge0-api
JUDGE0_API_URL=https://api.onlinecompiler.io/api/judge0
JUDGE0_API_KEY=your_api_key_here
EXECUTION_TIMEOUT_MS=15000
```

> `server/.env` is gitignored and never exposed to the browser. Without valid credentials or a verified Docker sandbox, Mode B remains safely disabled (fail-closed).

---

## Build, Run, and Test Commands

### 1. Build & Test the Custom Compiler
```powershell
mingw32-make clean
mingw32-make all
mingw32-make test
```

### 2. Start the Backend Server (`server/`)
```powershell
cd server
npm install
npm run dev
# Listening on http://localhost:4000
```

### 3. Start the Frontend Dev Server (`frontend/`)
```powershell
cd frontend
npm install
npm run dev
# Listening on http://localhost:5173 (proxies /api -> http://localhost:4000)
```

### 4. Run All Test Suites & Production Builds
```powershell
# Custom Compiler C/Flex/Bison Suite
mingw32-make test

# Backend TypeScript Check & Test Suite
cd server
npm run build
npm test

# Frontend TypeScript Check, Production Build & Test Suite
cd ..\frontend
npm run build
npm test
```

---

## Verified Test Results

| Suite | Command | Result |
| :--- | :--- | :--- |
| **Custom Compiler (`src/` + `tests/`)** | `mingw32-make test` | **17 / 17 passed** |
| **Backend (`server/`)** | `npm run build; npm test` | `tsc --noEmit` exit `0`; **4 test files, 36 / 36 tests passed** |
| **Frontend (`frontend/`)** | `npm run build; npm test` | `tsc -b && vite build` exit `0`; **11 test files, 91 / 91 tests passed** |
