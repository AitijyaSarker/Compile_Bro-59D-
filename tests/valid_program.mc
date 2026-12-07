/* Non-trivial valid program testing all mandatory features:
   - int, float, bool types
   - nested blocks & shadowing
   - arithmetic precedence, relational, logical operators
   - if, if-else, while, print
*/
int sum;
int i;
float avg;
bool active;

sum = 0;
i = 1;
active = true;

while (i <= 5 && active) {
    int step;
    step = i * 2 + 1;
    sum = sum + step;
    i = i + 1;
}

avg = sum / 5.0;

if (sum > 20 || !active) {
    print sum;
} else {
    print avg;
}
