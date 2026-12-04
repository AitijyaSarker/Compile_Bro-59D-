import type { LanguageAdapter } from "./types.js";

export const javascriptAdapter: LanguageAdapter = {
  id: "javascript",
  name: "JavaScript",
  versionHint: "Node.js",
  monacoLanguage: "javascript",
  requiresCompilation: false,
  actionLabel: "Run",
  starterCode: `const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trim();

if (input) {
  console.log(\`Received: \${input}\`);
} else {
  console.log("Hello from JavaScript!");
}
`,
  buildSpec() {
    return {
      entryFile: "main.js",
      runCmd: ["node", "--max-old-space-size=128", "main.js"],
      runTimeoutMs: 5000,
    };
  },
};
