// Operator precedence and nested scope demonstration
int a;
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
