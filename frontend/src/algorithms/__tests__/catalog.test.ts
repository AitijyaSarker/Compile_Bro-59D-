import { describe, expect, it } from "vitest";
import {
  ALGORITHM_CATALOG,
  generateAlgorithmTrace,
  getAlgorithmById,
  getAlgorithmsByCategory,
  getAllAlgorithmIds,
} from "../index";
import type { AlgorithmId } from "../types";

const EXPECTED_IDS: AlgorithmId[] = [
  "bubble",
  "selection",
  "insertion",
  "merge",
  "quick",
  "linear",
  "binary",
];

describe("Algorithm Learning Catalog (Milestone 2)", () => {
  it("contains all seven algorithms with no duplicate IDs", () => {
    expect(ALGORITHM_CATALOG.length).toBe(7);
    const ids = ALGORITHM_CATALOG.map((a) => a.id);
    expect(new Set(ids).size).toBe(7);
    for (const expected of EXPECTED_IDS) {
      expect(ids).toContain(expected);
    }
    expect(getAllAlgorithmIds()).toEqual(ids);
  });

  it("provides every required metadata field with non-empty educational content", () => {
    for (const entry of ALGORITHM_CATALOG) {
      expect(entry.name.trim().length).toBeGreaterThan(0);
      expect(["sorting", "searching"]).toContain(entry.category);
      expect(entry.shortDescription.trim().length).toBeGreaterThan(10);
      expect(entry.introduction.trim().length).toBeGreaterThan(20);
      expect(entry.howItWorks.length).toBeGreaterThanOrEqual(4);
      expect(entry.pseudocode.length).toBeGreaterThanOrEqual(6);
      expect(entry.timeComplexity.best).toBeTruthy();
      expect(entry.timeComplexity.average).toBeTruthy();
      expect(entry.timeComplexity.worst).toBeTruthy();
      expect(entry.spaceComplexity).toBeTruthy();
      expect(entry.advantages.length).toBeGreaterThanOrEqual(2);
      expect(entry.disadvantages.length).toBeGreaterThanOrEqual(1);
      expect(entry.whenToUse.trim().length).toBeGreaterThan(10);
      expect(entry.example.input.length).toBeGreaterThan(0);
      expect(entry.example.output.trim().length).toBeGreaterThan(0);
      expect(entry.example.walkthrough.trim().length).toBeGreaterThan(10);
      expect(entry.keyTakeaway.trim().length).toBeGreaterThan(10);

      if (entry.category === "sorting") {
        expect(typeof entry.stable).toBe("boolean");
        expect(typeof entry.inPlace).toBe("boolean");
      } else {
        expect(entry.stable).toBeNull();
        expect(typeof entry.inPlace).toBe("boolean");
      }
    }
  });

  it("groups algorithms accurately by category and supports safe ID lookup", () => {
    const sorting = getAlgorithmsByCategory("sorting");
    const searching = getAlgorithmsByCategory("searching");

    expect(sorting.map((a) => a.id)).toEqual([
      "bubble",
      "selection",
      "insertion",
      "merge",
      "quick",
    ]);
    expect(searching.map((a) => a.id)).toEqual(["linear", "binary"]);

    for (const id of EXPECTED_IDS) {
      const found = getAlgorithmById(id);
      expect(found).toBeDefined();
      expect(found?.id).toBe(id);
    }

    expect(getAlgorithmById("unknown-algo")).toBeUndefined();
    expect(getAlgorithmById("")).toBeUndefined();
    expect(getAlgorithmById("toString")).toBeUndefined();
  });

  it("documents accurate complexities, space usage, and Binary Search sorted-input warning", () => {
    const bubble = getAlgorithmById("bubble")!;
    expect(bubble.timeComplexity).toEqual({ best: "O(n)", average: "O(n²)", worst: "O(n²)" });
    expect(bubble.stable).toBe(true);
    expect(bubble.inPlace).toBe(true);

    const selection = getAlgorithmById("selection")!;
    expect(selection.timeComplexity).toEqual({ best: "O(n²)", average: "O(n²)", worst: "O(n²)" });
    expect(selection.stable).toBe(false);
    expect(selection.inPlace).toBe(true);

    const insertion = getAlgorithmById("insertion")!;
    expect(insertion.timeComplexity).toEqual({ best: "O(n)", average: "O(n²)", worst: "O(n²)" });
    expect(insertion.stable).toBe(true);
    expect(insertion.inPlace).toBe(true);

    const merge = getAlgorithmById("merge")!;
    expect(merge.timeComplexity).toEqual({
      best: "O(n log n)",
      average: "O(n log n)",
      worst: "O(n log n)",
    });
    expect(merge.spaceComplexity).toContain("O(n)");
    expect(merge.stable).toBe(true);
    expect(merge.inPlace).toBe(false);

    const quick = getAlgorithmById("quick")!;
    expect(quick.timeComplexity).toEqual({
      best: "O(n log n)",
      average: "O(n log n)",
      worst: "O(n²)",
    });
    expect(quick.stable).toBe(false);
    expect(quick.inPlace).toBe(true);

    const linear = getAlgorithmById("linear")!;
    expect(linear.timeComplexity).toEqual({ best: "O(1)", average: "O(n)", worst: "O(n)" });
    expect(linear.requiresSortedInput).toBe(false);

    const binary = getAlgorithmById("binary")!;
    expect(binary.timeComplexity).toEqual({
      best: "O(1)",
      average: "O(log n)",
      worst: "O(log n)",
    });
    expect(binary.requiresSortedInput).toBe(true);
    expect(binary.introduction.toLowerCase()).toContain("sorted");
    expect(binary.disadvantages.join(" ").toLowerCase()).toContain("sorted");
  });

  it("ensures every pseudocodeLine emitted by all 7 trace generators maps to a valid catalog pseudocode line", () => {
    const sampleInputs: Record<AlgorithmId, Array<{ arr: number[]; target?: number }>> = {
      bubble: [{ arr: [] }, { arr: [1] }, { arr: [5, 2, 8, 1] }, { arr: [1, 2, 3] }],
      selection: [{ arr: [] }, { arr: [1] }, { arr: [7, 3, 9, 1] }],
      insertion: [{ arr: [] }, { arr: [1] }, { arr: [5, 8, 3] }],
      merge: [{ arr: [] }, { arr: [1] }, { arr: [3, 8, 1, 2] }],
      quick: [{ arr: [] }, { arr: [1] }, { arr: [3, 1, 2] }, { arr: [9, 5, 2, 7, 1] }],
      linear: [
        { arr: [], target: 5 },
        { arr: [4, 9, 2, 7], target: 2 },
        { arr: [4, 9, 2, 7], target: 99 },
      ],
      binary: [
        { arr: [], target: 5 },
        { arr: [2, 5, 8, 12, 16, 23], target: 16 },
        { arr: [2, 5, 8, 12, 16, 23], target: 1 },
        { arr: [2, 5, 8, 12, 16, 23], target: 99 },
      ],
    };

    for (const entry of ALGORITHM_CATALOG) {
      const cases = sampleInputs[entry.id];
      for (const tc of cases) {
        const trace = generateAlgorithmTrace(entry.id, tc.arr, tc.target);
        expect(trace.algorithmId).toBe(entry.id);

        for (const step of trace.steps) {
          if (step.pseudocodeLine !== null) {
            expect(step.pseudocodeLine).toBeGreaterThanOrEqual(1);
            expect(step.pseudocodeLine).toBeLessThanOrEqual(entry.pseudocode.length);

            const lineText = entry.pseudocode[step.pseudocodeLine - 1].toLowerCase();
            if (step.operation === "init") {
              expect(lineText).toContain("procedure");
            } else if (step.operation === "found") {
              expect(lineText).toContain("return");
            } else if (step.operation === "not-found") {
              expect(lineText).toContain("-1");
            }
          }
        }
      }
    }
  });
});
