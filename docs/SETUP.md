# CompileBRO Windows Setup & Development Guide

This guide documents the Windows development environment, toolchain verification, Git workflow for a two-person team sharing one Windows laptop, and security notes.

---

## 1. Verified Windows Toolchain

| Tool | Expected / Verified Version | Notes |
| :--- | :--- | :--- |
| **GCC / G++** | `16.2.0` (`C:\msys64\ucrt64\bin`) | Compiles the custom C compiler and C/C++ runner jobs |
| **Flex** | `2.6.4` (`C:\msys64\usr\bin\flex.exe`) | Generates the lexical analyzer from `src/lexer/lexer.l` |
| **Bison** | `3.8.2` (`C:\msys64\usr\bin\bison.exe`) | Generates the parser from `src/parser/parser.y` |
| **Make** | `mingw32-make` (`C:\MinGW\bin\mingw32-make.exe`) | Runs `Makefile` targets on Windows |
| **Node.js / npm** | `v22.12.0` / `10.9.0` | Runs backend (`server/`), frontend (`frontend/`), and JS runner |
| **Python** | `3.13.7` | Runs Python runner jobs |
| **Java (JDK)** | `24.0.2` (`javac` & `java`) | Compiles and runs Java runner jobs |
| **Git** | `2.47.1` | Version control |

### PATH Verification (PowerShell)

Run the following in PowerShell to confirm all tools are available:

```powershell
gcc --version | Select-Object -First 1
flex --version
bison --version | Select-Object -First 1
mingw32-make --version | Select-Object -First 1
node --version
python --version
java -version
```

> **Note:** On Windows, `make` is not installed by default; use `mingw32-make` in PowerShell or CMD.

---

## 2. Two-Person Team Git Workflow on One Windows Laptop

To ensure both team members' commits are accurately attributed on GitHub when sharing one Windows machine:

### Option A: Per-Session Author Identity (HTTPS + Git Credential Manager)

Before Member 1 or Member 2 works and commits:

```powershell
# Set local repo author for the active contributor
git config user.name "Member Name"
git config user.email "member-github-email@example.com"
```

### Option B: Separate SSH Keys via `~/.ssh/config` (Recommended for Seamless Switching)

1. Generate two SSH keys (`id_ed25519_member1` and `id_ed25519_member2`).
2. Add host aliases in `C:\Users\<YourUser>\.ssh\config`:

```sshconfig
Host github-member1
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_ed25519_member1

Host github-member2
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_ed25519_member2
```

3. Use the matching host alias when pushing or pulling, and update `git config user.name` / `git config user.email` for each contributor's commits.

### Branching Rules

- `main`: stable integrated code only.
- `frontend`: frontend UI & learning modules.
- `backend`: custom compiler (`src/`), backend API (`server/`), and runner (`runner/`).

Never commit `Project Manual/`, `.env` files, `node_modules/`, `build/`, `lex.yy.c`, or `*.tab.c`.

---

## 3. Execution Security & Sandbox Note

- Docker is **not** installed in the current Windows environment.
- Multi-language code execution (Phase 4) will run inside a **local development process sandbox** (isolated temporary working directory, strict execution timeouts, output size caps, and scrubbed environment variables).
- This local sandbox is intended for **development and academic demonstration only** and is **not production-safe** against untrusted code without container/OS-level isolation (e.g., Docker or nsjail on Linux).
