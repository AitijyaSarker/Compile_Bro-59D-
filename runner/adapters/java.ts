import type { LanguageAdapter } from "./types.js";

export const javaAdapter: LanguageAdapter = {
  id: "java",
  name: "Java",
  versionHint: "OpenJDK",
  monacoLanguage: "java",
  requiresCompilation: true,
  actionLabel: "Compile & Run",
  starterCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLine()) {
            System.out.println("Input: " + sc.nextLine());
        } else {
            System.out.println("Hello from Java!");
        }
    }
}
`,
  buildSpec() {
    return {
      entryFile: "Main.java",
      compileCmd: ["javac", "Main.java"],
      runCmd: ["java", "-Xmx128m", "Main"],
      compileTimeoutMs: 12000,
      runTimeoutMs: 5000,
    };
  },
};
