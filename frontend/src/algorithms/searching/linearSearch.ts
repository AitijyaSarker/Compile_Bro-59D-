import { TraceRecorder } from "../traceBuilder";
import type { AlgorithmTrace } from "../types";

export function generateLinearSearchSteps(
  input: readonly number[],
  target: number
): AlgorithmTrace {
  const rec = new TraceRecorder("linear", "searching", input, target);
  const n = rec.length;

  rec.emit({
    operation: "init",
    pseudocodeLine: 1,
    searchRange: n > 0 ? [0, n - 1] : null,
    explanation:
      n === 0
        ? `Array is empty; target ${target} cannot be found.`
        : `Starting Linear Search for target ${target} across ${n} element${n === 1 ? "" : "s"}.`,
  });

  if (n === 0) {
    rec.emit({
      operation: "not-found",
      pseudocodeLine: 6,
      explanation: `Target ${target} was not found because the array is empty.`,
    });
    return rec.finalize();
  }

  for (let i = 0; i < n; i++) {
    const val = rec.at(i);
    rec.incComparisons(1);

    rec.emit({
      operation: "check",
      pseudocodeLine: 3,
      activeIndices: [i],
      comparedIndices: [i],
      searchRange: [i, n - 1],
      explanation: `Checking index ${i}: comparing ${val} with target ${target}.`,
    });

    if (val === target) {
      rec.setFound(i);
      rec.emit({
        operation: "found",
        pseudocodeLine: 4,
        activeIndices: [i],
        foundIndex: i,
        searchRange: [i, i],
        explanation: `Match found! Target ${target} is at index ${i}.`,
      });
      return rec.finalize();
    }

    rec.markChecked(i);
  }

  rec.emit({
    operation: "not-found",
    pseudocodeLine: 6,
    searchRange: null,
    explanation: `Checked all ${n} element${n === 1 ? "" : "s"}; target ${target} is not in the array.`,
  });

  return rec.finalize();
}
