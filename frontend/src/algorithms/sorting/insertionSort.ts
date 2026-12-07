import { TraceRecorder } from "../traceBuilder";
import type { AlgorithmTrace } from "../types";

export function generateInsertionSortSteps(input: readonly number[]): AlgorithmTrace {
  const rec = new TraceRecorder("insertion", "sorting", input);
  const n = rec.length;

  rec.emit({
    operation: "init",
    pseudocodeLine: 1,
    explanation:
      n === 0
        ? "Array is empty; nothing to sort."
        : `Starting Insertion Sort on ${n} element${n === 1 ? "" : "s"}.`,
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

  for (let i = 1; i < n; i++) {
    const key = rec.at(i);
    let j = i - 1;

    rec.emit({
      operation: "select",
      pseudocodeLine: 3,
      activeIndices: [i],
      subarrayRange: [0, i],
      auxValues: [{ label: "Key", value: key }],
      explanation: `Picked Key = ${key} at index ${i} to insert into sorted prefix [0..${i - 1}].`,
    });

    while (j >= 0) {
      const current = rec.at(j);
      rec.incComparisons(1);
      rec.emit({
        operation: "compare",
        pseudocodeLine: 5,
        activeIndices: [j + 1],
        comparedIndices: [j],
        subarrayRange: [0, i],
        auxValues: [{ label: "Key", value: key }],
        explanation: `Comparing held Key (${key}) with index ${j} (${current}).`,
      });

      if (current > key) {
        rec.write(j + 1, current);
        rec.emit({
          operation: "write",
          pseudocodeLine: 6,
          activeIndices: [j],
          writtenIndices: [j + 1],
          subarrayRange: [0, i],
          auxValues: [{ label: "Key", value: key }],
          explanation: `${current} > ${key}, shifting index ${j} (${current}) right to index ${j + 1}.`,
        });
        j--;
      } else {
        break;
      }
    }

    if (j + 1 !== i) {
      rec.write(j + 1, key);
      rec.emit({
        operation: "write",
        pseudocodeLine: 8,
        activeIndices: [j + 1],
        writtenIndices: [j + 1],
        subarrayRange: [0, i],
        explanation: `Inserting held Key (${key}) into index ${j + 1}.`,
      });
    } else {
      rec.emit({
        operation: "select",
        pseudocodeLine: 8,
        activeIndices: [i],
        subarrayRange: [0, i],
        explanation: `Key (${key}) is already in the right position at index ${i}.`,
      });
    }
  }

  rec.markAllSorted();
  rec.emit({
    operation: "complete",
    pseudocodeLine: 9,
    explanation: "Insertion Sort complete. All elements are in sorted order.",
  });
  return rec.finalize();
}
