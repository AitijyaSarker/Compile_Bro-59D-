import { describe, expect, it } from "vitest";
import { generateAlgorithmTrace } from "../index";
import type { SortingAlgorithmId } from "../types";

const SORTING_ALGORITHMS: SortingAlgorithmId[] = [
  "bubble",
  "selection",
  "insertion",
  "merge",
  "quick",
];

describe("Sorting Algorithm Generators", () => {
  const testCases: Array<{ name: string; input: number[] }> = [
    { name: "empty array", input: [] },
    { name: "single element", input: [42] },
    { name: "duplicate values", input: [5, 1, 5, 2, 1, 3] },
    { name: "already sorted", input: [1, 2, 3, 4, 5] },
    { name: "reverse sorted", input: [9, 7, 5, 3, 1] },
    { name: "negative numbers", input: [-10, 4, -2, 0, -10, 7] },
  ];

  for (const algo of SORTING_ALGORITHMS) {
    describe(`${algo} sort`, () => {
      for (const tc of testCases) {
        it(`sorts ${tc.name} correctly without mutating input`, () => {
          const originalCopy = [...tc.input];
          const expectedSorted = [...tc.input].sort((a, b) => a - b);

          const trace = generateAlgorithmTrace(algo, tc.input);

          expect(tc.input).toEqual(originalCopy);
          expect(trace.finalArray).toEqual(expectedSorted);
          expect(trace.steps[0].operation).toBe("init");
          expect(trace.steps[trace.steps.length - 1].operation).toBe("complete");
          expect(trace.steps[trace.steps.length - 1].array).toEqual(expectedSorted);

          const finalSortedIndices = trace.steps[trace.steps.length - 1].sortedIndices;
          expect(finalSortedIndices).toEqual(
            Array.from({ length: tc.input.length }, (_, i) => i)
          );
        });
      }
    });
  }

  it("Merge Sort records writes without reporting array overwrites as swaps", () => {
    const trace = generateAlgorithmTrace("merge", [5, 2, 8, 1, 4]);
    expect(trace.totalSwaps).toBe(0);
    expect(trace.totalWrites).toBeGreaterThan(0);
    expect(trace.totalComparisons).toBeGreaterThan(0);
    expect(trace.steps.every((s) => s.swaps === 0)).toBe(true);
    expect(trace.steps.some((s) => s.operation === "write" && s.writtenIndices.length === 1)).toBe(
      true
    );
  });

  it("Insertion Sort records writes/shifts without reporting swaps", () => {
    const trace = generateAlgorithmTrace("insertion", [5, 3, 1, 4, 2]);
    expect(trace.totalSwaps).toBe(0);
    expect(trace.totalWrites).toBeGreaterThan(0);
    expect(trace.steps.every((s) => s.swaps === 0)).toBe(true);
  });

  it("Bubble Sort exits early on an already-sorted array", () => {
    const trace = generateAlgorithmTrace("bubble", [1, 2, 3, 4, 5]);
    expect(trace.totalSwaps).toBe(0);
    expect(trace.totalWrites).toBe(0);
    expect(trace.totalComparisons).toBe(4);
  });

  it("Swap-based algorithms report writes equal to 2 * swaps", () => {
    for (const algo of ["bubble", "selection", "quick"] as SortingAlgorithmId[]) {
      const trace = generateAlgorithmTrace(algo, [4, 1, 3, 2]);
      expect(trace.totalSwaps).toBeGreaterThan(0);
      expect(trace.totalWrites).toBe(trace.totalSwaps * 2);
    }
  });

  it("Merge Sort never highlights stale overwritten indices in comparedIndices (regression: [3, 8, 1, 2])", () => {
    const trace = generateAlgorithmTrace("merge", [3, 8, 1, 2]);
    expect(trace.finalArray).toEqual([1, 2, 3, 8]);
    expect(trace.totalSwaps).toBe(0);

    const compareSteps = trace.steps.filter((s) => s.operation === "compare");
    expect(compareSteps.length).toBeGreaterThan(0);

    for (const step of compareSteps) {
      expect(step.auxValues.length).toBe(2);
      expect(step.auxValues.map((v) => v.label)).toEqual(["Left", "Right"]);
      const leftVal = step.auxValues[0].value;
      const rightVal = step.auxValues[1].value;
      expect(step.explanation).toContain(`Left (${leftVal}) and Right (${rightVal})`);

      /* Every index still listed in comparedIndices must actually hold its compared value */
      for (const idx of step.comparedIndices) {
        const valAtIdx = step.array[idx];
        expect(valAtIdx === leftVal || valAtIdx === rightVal).toBe(true);
      }
      /* Target slot k must not be falsely cited when overwritten */
      const targetK = step.activeIndices[0];
      const staleStep = compareSteps.find(
        (s) => s.stepNumber === step.stepNumber && s.activeIndices[0] === 1
      );
      if (staleStep) {
        expect(staleStep.comparedIndices).not.toContain(0);
        expect(staleStep.comparedIndices).toEqual([3]);
        expect(staleStep.array[3]).toBe(2);
      }
      void targetK;
    }
  });

  it("Insertion Sort separates held Key from array elements during shifting (regression: [5, 8, 3])", () => {
    const trace = generateAlgorithmTrace("insertion", [5, 8, 3]);
    expect(trace.finalArray).toEqual([3, 5, 8]);
    expect(trace.totalSwaps).toBe(0);

    const compareSteps = trace.steps.filter((s) => s.operation === "compare");
    expect(compareSteps.length).toBeGreaterThan(0);

    for (const step of compareSteps) {
      expect(step.auxValues.length).toBe(1);
      expect(step.auxValues[0].label).toBe("Key");
      expect(step.comparedIndices.length).toBe(1);

      const j = step.comparedIndices[0];
      const keyVal = step.auxValues[0].value;
      expect(step.explanation).toContain(`held Key (${keyVal}) with index ${j} (${step.array[j]})`);
      /* Must never cite stale duplicate slot j + 1 as a compared index */
      expect(step.comparedIndices).not.toContain(j + 1);
      expect(step.activeIndices).toEqual([j + 1]);
    }
  });

  it("Quick Sort emits distinct sorted steps for one-element base cases without duplicates (regression: [3, 1, 2])", () => {
    const trace = generateAlgorithmTrace("quick", [3, 1, 2]);
    expect(trace.finalArray).toEqual([1, 2, 3]);

    const sortedSteps = trace.steps.filter((s) => s.operation === "sorted");
    /* Pivot 2 at idx 1, plus single-element base cases at idx 0 and idx 2 */
    expect(sortedSteps.length).toBe(3);

    let prevLen = 0;
    for (const step of sortedSteps) {
      expect(step.sortedIndices.length).toBe(prevLen + 1);
      prevLen = step.sortedIndices.length;
    }
    expect(sortedSteps[sortedSteps.length - 1].sortedIndices).toEqual([0, 1, 2]);
  });
});
