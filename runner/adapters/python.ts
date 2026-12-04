import type { LanguageAdapter } from "./types.js";

export const pythonAdapter: LanguageAdapter = {
  id: "python",
  name: "Python",
  versionHint: "Python 3",
  monacoLanguage: "python",
  requiresCompilation: false,
  actionLabel: "Run",
  starterCode: `import sys

data = sys.stdin.read().strip()
if data:
    print(f"Echo: {data}")
else:
    print("Hello from Python!")
`,
  buildSpec() {
    return {
      entryFile: "main.py",
      runCmd: ["python3", "-I", "main.py"],
      runTimeoutMs: 5000,
    };
  },
};
