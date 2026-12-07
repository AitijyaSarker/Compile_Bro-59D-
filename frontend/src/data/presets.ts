export interface CodePreset {
  id: string;
  label: string;
  code: string;
}

export const CODE_PRESETS: CodePreset[] = [
  {
    id: "manual-sample",
    label: "Manual Section 5.5 Sample",
    code: `// Manual Section 5.5 Sample Program
int x;
int y;
bool flag;

x = 10;
y = 0;
flag = true;

while (x > 0) {
    y = y + x;
    x = x - 1;
}

if (flag == true) {
    print y;
} else {
    print x;
}
`,
  },
  {
    id: "precedence-scope",
    label: "Precedence & Nested Scope",
    code: `int a;
int b;
int c;
float ratio;

a = 5;
b = 10;
c = a + b * 2;
ratio = c / 2.0;

if (c > 20 && ratio >= 10.0) {
    int bonus;
    bonus = c % 3;
    print bonus;
}

print c;
`,
  },
  {
    id: "shadowing-collision",
    label: "Shadowing & TAC Naming",
    code: `int x_1;
int x;
x_1 = 10;
x = 1;

{
    int x;
    x = 20;
    print x;
}

print x;
print x_1;
`,
  },
  {
    id: "semantic-error-demo",
    label: "Error Demo (Type & Scope)",
    code: `bool b = 5 + 3.2;
int outer;
outer = 1;

if (outer == 1) {
    int secret;
    secret = 42;
}

print secret;
`,
  },
];
