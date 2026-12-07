import { describe, expect, it } from "vitest";
import { generateAlgorithmTrace } from "../index";
import type { AlgorithmId } from "../types";

const ALL_ALGORITHMS: AlgorithmId[] = [
  "bubble",
  "selection",
  "insertion",
  "merge",
  "quick",
  "linear",
  "binary",
];

describe("Deterministic Step Engine Invariants", () => {
  it("produces identical deterministic traces across repeated runs", () => {
    const sample = [12, -3, 7, 0, 7, 4];
    const sortedSample = [...sample].sort((a, b) => a - b);

    for (const algo of ALL_ALGORITHMS) {
      const input = algo === "binary" ? sortedSample : sample;
      const target = algo === "linear" || algo === "binary" ? 7 : undefined;

      const traceA = generateAlgorithmTrace(algo, input, target);
      const traceB = generateAlgorithmTrace(algo, input, target);

      expect(JSON.stringify(traceA)).toBe(JSON.stringify(traceB));
      expect(traceA.steps.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("maintains sequential stepNumber, monotonic counters, and immutable snapshots for Next/Prev", () => {
    const trace = generateAlgorithmTrace("quick", [8, 3, 11, 2, 9, 1]);

    for (let i = 0; i < trace.steps.length; i++) {
      const step = trace.steps[i];
      expect(step.stepNumber).toBe(i);
      expect(Object.isFrozen(step)).toBe(true);
      expect(Object.isFrozen(step.array)).toBe(true);
      expect(Object.isFrozen(step.auxValues)).toBe(true);
      for (const aux of step.auxValues) {
        expect(Object.isFrozen(aux)).toBe(true);
      }
      expect(step.explanation.length).toBeGreaterThan(0);

      if (i > 0) {
        const prev = trace.steps[i - 1];
        expect(step.comparisons).toBeGreaterThanOrEqual(prev.comparisons);
        expect(step.swaps).toBeGreaterThanOrEqual(prev.swaps);
        expect(step.writes).toBeGreaterThanOrEqual(prev.writes);
        expect(step.sortedIndices.length).toBeGreaterThanOrEqual(prev.sortedIndices.length);
      }
    }

    /* Simulate Next -> Prev navigation verifying initial state stays identical */
    let cursor = 0;
    const step0 = trace.steps[cursor];
    cursor = trace.steps.length - 1;
    const finalStep = trace.steps[cursor];
    expect(finalStep.array).toEqual([1, 2, 3, 8, 9, 11]);
    cursor = 0;
    expect(trace.steps[cursor]).toBe(step0);
    expect(trace.steps[cursor].array).toEqual([8, 3, 11, 2, 9, 1]);
  });

  it("reuses array snapshot references on read-only steps to avoid unnecessary duplication", () => {
    const trace = generateAlgorithmTrace("bubble", [1, 2, 3, 4, 5]);
    /* No swaps occur on already-sorted input, so every step shares the exact same frozen array ref */
    const firstRef = trace.steps[0].array;
    for (const step of trace.steps) {
      expect(step.array).toBe(firstRef);
    }
  });
});
