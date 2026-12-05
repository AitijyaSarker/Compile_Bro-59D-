import { TraceRecorder } from "../traceBuilder";
import type { AlgorithmTrace } from "../types";

export function generateMergeSortSteps(input: readonly number[]): AlgorithmTrace {
  const rec = new TraceRecorder("merge", "sorting", input);
  const n = rec.length;

  rec.emit({
    operation: "init",
    pseudocodeLine: 1,
    explanation:
      n === 0
        ? "Array is empty; nothing to sort."
        : `Starting Merge Sort on ${n} element${n === 1 ? "" : "s"}.`,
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

  function merge(left: number, mid: number, right: number): void {
    const leftArr = rec.values.slice(left, mid + 1);
    const rightArr = rec.values.slice(mid + 1, right + 1);

    rec.emit({
      operation: "partition",
      pseudocodeLine: 6,
      subarrayRange: [left, right],
      explanation: `Merging sorted halves [${left}..${mid}] and [${mid + 1}..${right}].`,
    });

    let i = 0;
    let j = 0;
    let k = left;

    while (i < leftArr.length && j < rightArr.length) {
      const lVal = leftArr[i];
      const rVal = rightArr[j];
      const leftSrcIdx = left + i;
      const rightSrcIdx = mid + 1 + j;
      const validComparedIndices: number[] = [];
      if (leftSrcIdx >= k) validComparedIndices.push(leftSrcIdx);
      if (rightSrcIdx >= k) validComparedIndices.push(rightSrcIdx);

      rec.incComparisons(1);
      rec.emit({
        operation: "compare",
        pseudocodeLine: 7,
        activeIndices: [k],
        comparedIndices: validComparedIndices,
        subarrayRange: [left, right],
        auxValues: [
          { label: "Left", value: lVal },
          { label: "Right", value: rVal },
        ],
        explanation: `Comparing Left (${lVal}) and Right (${rVal}) for target index ${k}.`,
      });

      if (lVal <= rVal) {
        rec.write(k, lVal);
        rec.emit({
          operation: "write",
          pseudocodeLine: 8,
          activeIndices: [k],
          writtenIndices: [k],
          subarrayRange: [left, right],
          explanation: `Writing smaller value ${lVal} into index ${k}.`,
        });
        i++;
      } else {
        rec.write(k, rVal);
        rec.emit({
          operation: "write",
          pseudocodeLine: 8,
          activeIndices: [k],
          writtenIndices: [k],
          subarrayRange: [left, right],
          explanation: `Writing smaller value ${rVal} into index ${k}.`,
        });
        j++;
      }
      k++;
    }

    while (i < leftArr.length) {
      const val = leftArr[i];
      rec.write(k, val);
      rec.emit({
        operation: "write",
        pseudocodeLine: 9,
        activeIndices: [k],
        writtenIndices: [k],
        subarrayRange: [left, right],
        explanation: `Copying remaining left-half value ${val} to index ${k}.`,
      });
      i++;
      k++;
    }

    while (j < rightArr.length) {
      const val = rightArr[j];
      rec.write(k, val);
      rec.emit({
        operation: "write",
        pseudocodeLine: 9,
        activeIndices: [k],
        writtenIndices: [k],
        subarrayRange: [left, right],
        explanation: `Copying remaining right-half value ${val} to index ${k}.`,
      });
      j++;
      k++;
    }
  }

  function mergeSort(left: number, right: number): void {
    if (left >= right) return;
    const mid = Math.floor((left + right) / 2);

    rec.emit({
      operation: "partition",
      pseudocodeLine: 3,
      subarrayRange: [left, right],
      explanation: `Splitting range [${left}..${right}] at midpoint ${mid}.`,
    });

    mergeSort(left, mid);
    mergeSort(mid + 1, right);
    merge(left, mid, right);
  }

  mergeSort(0, n - 1);
  rec.markAllSorted();
  rec.emit({
    operation: "complete",
    pseudocodeLine: 10,
    explanation: "Merge Sort complete. All elements are in sorted order.",
  });

  return rec.finalize();
}
