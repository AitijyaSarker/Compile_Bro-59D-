// Regression test: global x_1, global x, and multiple nested-scope shadowed x variables
int x_1;
int x;
x_1 = 10;
x = 1;

{
    int x;
    x = 20;
    {
        int x;
        x = 30;
        print x;
    }
    print x;
}

print x;
print x_1;
