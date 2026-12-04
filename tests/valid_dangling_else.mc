// Dangling-else resolution test: else must bind to the inner if
int a;
a = 1;
if (a == 1)
    if (a > 5)
        print 1;
    else
        print 2;
