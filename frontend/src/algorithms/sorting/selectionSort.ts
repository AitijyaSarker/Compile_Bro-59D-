import { TraceRecorder } from "../traceBuilder";
import type { AlgorithmTrace } from "../types";

export function generateSelectionSortSteps(input: readonly number[]): AlgorithmTrace {
  const rec = new TraceRecorder("selection", "sorting", input);
  const n = rec.length;

  rec.emit({
    operation: "init",
    pseudocodeLine: 1,
    explanation:
      n === 0
        ? "Array is empty; nothing to sort."
        : `Starting Selection Sort on ${n} element${n === 1 ? "" : "s"}.`,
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

  for (let i = 0; i < n - 1; i++) {
    let minIndex = i;
    rec.emit({
      operation: "select",
      pseudocodeLine: 3,
      activeIndices: [minIndex],
      explanation: `Selecting index ${i} (${rec.at(i)}) as the initial minimum for pass ${i + 1}.`,
    });

    for (let j = i + 1; j < n; j++) {
      const candVal = rec.at(j);
      const minVal = rec.at(minIndex);
      rec.incComparisons(1);
      rec.emit({
        operation: "compare",
        pseudocodeLine: 5,
        activeIndices: [minIndex],
        comparedIndices: [minIndex, j],
        explanation: `Comparing current minimum ${minVal} (index ${minIndex}) with ${candVal} (index ${j}).`,
      });

      if (candVal < minVal) {
        minIndex = j;
        rec.emit({
          operation: "select",
          pseudocodeLine: 6,
          activeIndices: [minIndex],
          explanation: `Found new minimum ${candVal} at index ${minIndex}.`,
        });
      }
    }

    if (minIndex !== i) {
      const oldVal = rec.at(i);
      const minVal = rec.at(minIndex);
      rec.swap(i, minIndex);
      rec.emit({
        operation: "swap",
        pseudocodeLine: 7,
        activeIndices: [i],
        swappedIndices: [i, minIndex],
        writtenIndices: [i, minIndex],
        explanation: `Swapping minimum ${minVal} (index ${minIndex}) into index ${i} (replacing ${oldVal}).`,
      });
    }

    rec.markSorted(i);
    rec.emit({
      operation: "sorted",
      pseudocodeLine: 8,
      explanation: `Index ${i} (${rec.at(i)}) is now confirmed in its final sorted position.`,
    });
  }

  rec.markAllSorted();
  rec.emit({
    operation: "complete",
    pseudocodeLine: 9,
    explanation: "Selection Sort complete. All elements are in sorted order.",
  });
  return rec.finalize();
}
