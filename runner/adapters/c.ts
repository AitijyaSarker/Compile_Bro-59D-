import type { LanguageAdapter } from "./types.js";

export const cAdapter: LanguageAdapter = {
  id: "c",
  name: "C",
  versionHint: "GCC (C11)",
  monacoLanguage: "c",
  requiresCompilation: true,
  actionLabel: "Compile & Run",
  starterCode: `#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) == 1) {
        printf("Value: %d\\n", n * 2);
    } else {
        printf("Hello from C!\\n");
    }
    return 0;
}
`,
  buildSpec() {
    return {
      entryFile: "main.c",
      compileCmd: ["gcc", "-O2", "-std=c11", "main.c", "-o", "main"],
      runCmd: ["./main"],
      compileTimeoutMs: 10000,
      runTimeoutMs: 5000,
    };
  },
};
