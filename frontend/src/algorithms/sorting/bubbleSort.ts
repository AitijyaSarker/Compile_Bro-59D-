import { TraceRecorder } from "../traceBuilder";
import type { AlgorithmTrace } from "../types";

export function generateBubbleSortSteps(input: readonly number[]): AlgorithmTrace {
  const rec = new TraceRecorder("bubble", "sorting", input);
  const n = rec.length;

  rec.emit({
    operation: "init",
    pseudocodeLine: 1,
    explanation:
      n === 0
        ? "Array is empty; nothing to sort."
        : `Starting Bubble Sort on ${n} element${n === 1 ? "" : "s"}.`,
  });

  if (n <= 1) {
    if (n === 1) rec.markSorted(0);
    rec.emit({
      operation: "complete",
      pseudocodeLine: 9,
      explanation: "Array is already sorted.",
    });
    return rec.finalize();
  }

  for (let pass = 0; pass < n - 1; pass++) {
    let swappedInPass = false;
    const limit = n - 1 - pass;

    for (let j = 0; j < limit; j++) {
      const leftVal = rec.at(j);
      const rightVal = rec.at(j + 1);
      rec.incComparisons(1);
      rec.emit({
        operation: "compare",
        pseudocodeLine: 4,
        activeIndices: [j],
        comparedIndices: [j, j + 1],
        explanation: `Comparing index ${j} (${leftVal}) and index ${j + 1} (${rightVal}).`,
      });

      if (leftVal > rightVal) {
        rec.swap(j, j + 1);
        swappedInPass = true;
        rec.emit({
          operation: "swap",
          pseudocodeLine: 5,
          activeIndices: [j + 1],
          swappedIndices: [j, j + 1],
          writtenIndices: [j, j + 1],
          explanation: `${leftVal} > ${rightVal}, so swap index ${j} and index ${j + 1}.`,
        });
      }
    }

    rec.markSorted(limit);
    rec.emit({
      operation: "sorted",
      pseudocodeLine: 7,
      explanation: `Pass ${pass + 1} complete; element ${rec.at(limit)} is in its final position at index ${limit}.`,
    });

    if (!swappedInPass) {
      rec.markAllSorted();
      rec.emit({
        operation: "complete",
        pseudocodeLine: 9,
        explanation: "No swaps occurred in this pass — array is sorted early!",
      });
      return rec.finalize();
    }
  }

  rec.markAllSorted();
  rec.emit({
    operation: "complete",
    pseudocodeLine: 9,
    explanation: "Bubble Sort complete. All elements are in sorted order.",
  });
  return rec.finalize();
}
