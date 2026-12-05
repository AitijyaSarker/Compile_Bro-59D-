import { TraceRecorder } from "../traceBuilder";
import type { AlgorithmTrace } from "../types";
import { validateBinarySearchArray } from "../validation";

export class BinarySearchUnsortedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BinarySearchUnsortedError";
  }
}

export function generateBinarySearchSteps(
  input: readonly number[],
  target: number
): AlgorithmTrace {
  const sortedCheck = validateBinarySearchArray(input);
  if (!sortedCheck.ok) {
    throw new BinarySearchUnsortedError(sortedCheck.error);
  }

  const rec = new TraceRecorder("binary", "searching", input, target);
  const n = rec.length;

  rec.emit({
    operation: "init",
    pseudocodeLine: 1,
    searchRange: n > 0 ? [0, n - 1] : null,
    explanation:
      n === 0
        ? `Array is empty; target ${target} cannot be found.`
        : `Starting Binary Search for target ${target} in sorted range [0..${n - 1}].`,
  });

  if (n === 0) {
    rec.emit({
      operation: "not-found",
      pseudocodeLine: 9,
      explanation: `Target ${target} was not found because the array is empty.`,
    });
    return rec.finalize();
  }

  let low = 0;
  let high = n - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midVal = rec.at(mid);

    rec.incComparisons(1);
    rec.emit({
      operation: "check",
      pseudocodeLine: 4,
      activeIndices: [mid],
      comparedIndices: [mid],
      searchRange: [low, high],
      midIndex: mid,
      explanation: `Checking midpoint index ${mid} (${midVal}) within range [${low}..${high}] against target ${target}.`,
    });

    if (midVal === target) {
      rec.setFound(mid);
      rec.emit({
        operation: "found",
        pseudocodeLine: 5,
        activeIndices: [mid],
        searchRange: [mid, mid],
        midIndex: mid,
        foundIndex: mid,
        explanation: `Match found! Target ${target} is at index ${mid}.`,
      });
      return rec.finalize();
    }

    if (midVal < target) {
      const prevLow = low;
      for (let idx = low; idx <= mid; idx++) {
        rec.markChecked(idx);
      }
      low = mid + 1;
      if (low <= high) {
        rec.emit({
          operation: "narrow",
          pseudocodeLine: 7,
          searchRange: [low, high],
          midIndex: mid,
          explanation: `${midVal} < ${target}: discarding [${prevLow}..${mid}] and narrowing search to [${low}..${high}].`,
        });
      }
    } else {
      const prevHigh = high;
      for (let idx = mid; idx <= high; idx++) {
        rec.markChecked(idx);
      }
      high = mid - 1;
      if (low <= high) {
        rec.emit({
          operation: "narrow",
          pseudocodeLine: 8,
          searchRange: [low, high],
          midIndex: mid,
          explanation: `${midVal} > ${target}: discarding [${mid}..${prevHigh}] and narrowing search to [${low}..${high}].`,
        });
      }
    }
  }

  rec.emit({
    operation: "not-found",
    pseudocodeLine: 9,
    searchRange: null,
    midIndex: null,
    explanation: `Search range is empty (low > high); target ${target} is not in the array.`,
  });

  return rec.finalize();
}
