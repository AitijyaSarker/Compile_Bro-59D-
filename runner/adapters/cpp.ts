import type { LanguageAdapter } from "./types.js";

export const cppAdapter: LanguageAdapter = {
  id: "cpp",
  name: "C++",
  versionHint: "G++ (C++17)",
  monacoLanguage: "cpp",
  requiresCompilation: true,
  actionLabel: "Compile & Run",
  starterCode: `#include <iostream>

int main() {
    int x = 0;
    if (std::cin >> x) {
        std::cout << "Squared: " << (x * x) << std::endl;
    } else {
        std::cout << "Hello from C++!" << std::endl;
    }
    return 0;
}
`,
  buildSpec() {
    return {
      entryFile: "main.cpp",
      compileCmd: ["g++", "-O2", "-std=c++17", "main.cpp", "-o", "main"],
      runCmd: ["./main"],
      compileTimeoutMs: 10000,
      runTimeoutMs: 5000,
    };
  },
};
