// Semantic error test: scope violation (inner block variable used outside)
int outer;
outer = 1;

if (outer == 1) {
    int secret;
    secret = 42;
    print secret;
}

print secret;
