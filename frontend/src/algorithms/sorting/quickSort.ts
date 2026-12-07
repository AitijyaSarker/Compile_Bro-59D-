import { TraceRecorder } from "../traceBuilder";
import type { AlgorithmTrace } from "../types";

export function generateQuickSortSteps(input: readonly number[]): AlgorithmTrace {
  const rec = new TraceRecorder("quick", "sorting", input);
  const n = rec.length;

  rec.emit({
    operation: "init",
    pseudocodeLine: 1,
    explanation:
      n === 0
        ? "Array is empty; nothing to sort."
        : `Starting Quick Sort on ${n} element${n === 1 ? "" : "s"}.`,
  });

  if (n <= 1) {
    if (n === 1) rec.markSorted(0);
    rec.emit({
      operation: "complete",
      pseudocodeLine: 10,
      explanation: "Array is already sorted.",
    });
    return rec.finalize();
  }

  function partition(low: number, high: number): number {
    const pivotVal = rec.at(high);
    rec.emit({
      operation: "pivot",
      pseudocodeLine: 5,
      activeIndices: [high],
      pivotIndex: high,
      subarrayRange: [low, high],
      explanation: `Partitioning [${low}..${high}] using pivot ${pivotVal} at index ${high}.`,
    });

    let i = low - 1;
    for (let j = low; j < high; j++) {
      const val = rec.at(j);
      rec.incComparisons(1);
      rec.emit({
        operation: "compare",
        pseudocodeLine: 6,
        activeIndices: [j],
        comparedIndices: [j, high],
        pivotIndex: high,
        subarrayRange: [low, high],
        explanation: `Comparing index ${j} (${val}) against pivot ${pivotVal}.`,
      });

      if (val <= pivotVal) {
        i++;
        if (i !== j) {
          rec.swap(i, j);
          rec.emit({
            operation: "swap",
            pseudocodeLine: 7,
            activeIndices: [i],
            swappedIndices: [i, j],
            writtenIndices: [i, j],
            pivotIndex: high,
            subarrayRange: [low, high],
            explanation: `${val} <= ${pivotVal}; swapping index ${i} and index ${j}.`,
          });
        }
      }
    }

    const pivotFinal = i + 1;
    if (pivotFinal !== high) {
      rec.swap(pivotFinal, high);
      rec.emit({
        operation: "swap",
        pseudocodeLine: 8,
        activeIndices: [pivotFinal],
        swappedIndices: [pivotFinal, high],
        writtenIndices: [pivotFinal, high],
        pivotIndex: pivotFinal,
        subarrayRange: [low, high],
        explanation: `Placing pivot ${pivotVal} at its sorted index ${pivotFinal}.`,
      });
    }

    rec.markSorted(pivotFinal);
    rec.emit({
      operation: "sorted",
      pseudocodeLine: 9,
      pivotIndex: pivotFinal,
      subarrayRange: [low, high],
      explanation: `Pivot ${rec.at(pivotFinal)} is now fixed in its final sorted position at index ${pivotFinal}.`,
    });

    return pivotFinal;
  }

  function quickSort(low: number, high: number): void {
    if (low === high) {
      if (rec.markSorted(low)) {
        rec.emit({
          operation: "sorted",
          pseudocodeLine: 9,
          activeIndices: [low],
          subarrayRange: [low, high],
          explanation: `Single-element partition at index ${low} (${rec.at(low)}) is confirmed sorted.`,
        });
      }
      return;
    }
    if (low > high) return;

    const p = partition(low, high);
    quickSort(low, p - 1);
    quickSort(p + 1, high);
  }

  quickSort(0, n - 1);
  rec.markAllSorted();
  rec.emit({
    operation: "complete",
    pseudocodeLine: 10,
    explanation: "Quick Sort complete. All elements are in sorted order.",
  });

  return rec.finalize();
}
