export interface Judge0LanguageEntry {
  readonly judge0Id: number;
  readonly name: string;
  readonly requiresCompilation: boolean;
  readonly actionLabel: "Compile & Run" | "Run";
  readonly monacoLanguage: string;
  readonly versionHint: string;
  readonly starterCode: string;
}

/**
 * Verified language IDs from https://api.onlinecompiler.io/api/judge0/languages
 * Keep unverified languages out of this map so they remain disabled/coming_soon.
 */
export const JUDGE0_LANGUAGE_MAP: Readonly<Record<string, Judge0LanguageEntry>> = Object.freeze({
  c: {
    judge0Id: 103,
    name: "C (GCC)",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "c",
    versionHint: "GCC 15",
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello from C!\\n");\n    return 0;\n}\n`,
  },
  cpp: {
    judge0Id: 105,
    name: "C++ (G++)",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "cpp",
    versionHint: "GCC 15",
    starterCode: `#include <iostream>\n\nint main() {\n    std::cout << "Hello from C++!" << std::endl;\n    return 0;\n}\n`,
  },
  python: {
    judge0Id: 113,
    name: "Python (Python 3)",
    requiresCompilation: false,
    actionLabel: "Run",
    monacoLanguage: "python",
    versionHint: "Python 3.14",
    starterCode: `import sys\n\ndata = sys.stdin.read().strip()\nif data:\n    print(f"Echo: {data}")\nelse:\n    print("Hello from Python!")\n`,
  },
  java: {
    judge0Id: 91,
    name: "Java (OpenJDK)",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "java",
    versionHint: "OpenJDK 25",
    starterCode: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}\n`,
  },
  javascript: {
    judge0Id: 102,
    name: "JavaScript (Node.js)",
    requiresCompilation: false,
    actionLabel: "Run",
    monacoLanguage: "javascript",
    versionHint: "Node.js 24",
    starterCode: `const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\nconsole.log(input ? \`Echo: \${input}\` : "Hello from Node.js!");\n`,
  },
  go: {
    judge0Id: 107,
    name: "Go",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "go",
    versionHint: "Go 1.26",
    starterCode: `package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello from Go!")\n}\n`,
  },
  rust: {
    judge0Id: 108,
    name: "Rust",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "rust",
    versionHint: "Rust 1.93",
    starterCode: `fn main() {\n    println!("Hello from Rust!");\n}\n`,
  },
  typescript: {
    judge0Id: 101,
    name: "TypeScript",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "typescript",
    versionHint: "Deno 2",
    starterCode: `const message: string = "Hello from TypeScript!";\nconsole.log(message);\n`,
  },
  php: {
    judge0Id: 98,
    name: "PHP",
    requiresCompilation: false,
    actionLabel: "Run",
    monacoLanguage: "php",
    versionHint: "PHP 8.5",
    starterCode: `<?php\necho "Hello from PHP!\\n";\n`,
  },
  csharp: {
    judge0Id: 51,
    name: "C#",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "csharp",
    versionHint: ".NET 10",
    starterCode: `using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello from C#!");\n    }\n}\n`,
  },
  ruby: {
    judge0Id: 72,
    name: "Ruby",
    requiresCompilation: false,
    actionLabel: "Run",
    monacoLanguage: "ruby",
    versionHint: "Ruby 4.0",
    starterCode: `puts "Hello from Ruby!"\n`,
  },
  kotlin: {
    judge0Id: 111,
    name: "Kotlin",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "kotlin",
    versionHint: "Kotlin 2.4",
    starterCode: `fun main() {\n    println("Hello from Kotlin!")\n}\n`,
  },
  swift: {
    judge0Id: 83,
    name: "Swift",
    requiresCompilation: true,
    actionLabel: "Compile & Run",
    monacoLanguage: "swift",
    versionHint: "Swift 6.4",
    starterCode: `print("Hello from Swift!")\n`,
  },
});

export function getJudge0LanguageEntry(languageId: string): Judge0LanguageEntry | undefined {
  return JUDGE0_LANGUAGE_MAP[languageId];
}
