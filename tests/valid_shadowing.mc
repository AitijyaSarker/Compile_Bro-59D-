// Nested-scope variable shadowing and outer-variable lookup regression test
int x;
x = 1;
{
    int x;
    x = 2;
    print x;
}
x = x + 3;
print x;
