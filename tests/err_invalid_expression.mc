// Semantic error test: invalid expressions (logical ops on numbers, % on float)
int a;
float f;
bool r;
a = 5;
f = 2.5;
r = a && 10;
r = !a;
a = f % 2;
