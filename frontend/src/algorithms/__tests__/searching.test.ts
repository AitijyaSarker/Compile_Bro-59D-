import { describe, expect, it } from "vitest";
import { BinarySearchUnsortedError, generateAlgorithmTrace } from "../index";

describe("Searching Algorithm Generators", () => {
  describe("Linear Search", () => {
    it("handles empty array", () => {
      const trace = generateAlgorithmTrace("linear", [], 10);
      expect(trace.foundIndex).toBeNull();
      expect(trace.totalComparisons).toBe(0);
      expect(trace.totalSwaps).toBe(0);
      expect(trace.totalWrites).toBe(0);
      expect(trace.steps[trace.steps.length - 1].operation).toBe("not-found");
    });

    it("handles single-element found and not-found", () => {
      const found = generateAlgorithmTrace("linear", [7], 7);
      expect(found.foundIndex).toBe(0);
      expect(found.totalComparisons).toBe(1);
      expect(found.steps[found.steps.length - 1].operation).toBe("found");

      const missed = generateAlgorithmTrace("linear", [7], 9);
      expect(missed.foundIndex).toBeNull();
      expect(missed.totalComparisons).toBe(1);
      expect(missed.steps[missed.steps.length - 1].operation).toBe("not-found");
    });

    it("finds first matching index with duplicates and negative values", () => {
      const trace = generateAlgorithmTrace("linear", [-5, 3, -5, 10], -5);
      expect(trace.foundIndex).toBe(0);
      expect(trace.totalComparisons).toBe(1);

      const second = generateAlgorithmTrace("linear", [-5, 3, -5, 10], 10);
      expect(second.foundIndex).toBe(3);
      expect(second.totalComparisons).toBe(4);
    });
  });

  describe("Binary Search", () => {
    it("rejects unsorted arrays with BinarySearchUnsortedError", () => {
      expect(() => generateAlgorithmTrace("binary", [5, 2, 9], 2)).toThrow(
        BinarySearchUnsortedError
      );
    });

    it("handles empty array cleanly", () => {
      const trace = generateAlgorithmTrace("binary", [], 5);
      expect(trace.foundIndex).toBeNull();
      expect(trace.totalComparisons).toBe(0);
      expect(trace.steps[trace.steps.length - 1].operation).toBe("not-found");
    });

    it("handles single-element found and not-found", () => {
      const found = generateAlgorithmTrace("binary", [12], 12);
      expect(found.foundIndex).toBe(0);
      expect(found.totalComparisons).toBe(1);

      const missed = generateAlgorithmTrace("binary", [12], 3);
      expect(missed.foundIndex).toBeNull();
      expect(missed.totalComparisons).toBe(1);
    });

    it("finds target in sorted arrays including negative numbers and duplicates", () => {
      const arr = [-20, -5, 0, 4, 4, 12, 30];
      for (const target of [-20, 0, 4, 30]) {
        const trace = generateAlgorithmTrace("binary", arr, target);
        expect(trace.foundIndex).not.toBeNull();
        expect(arr[trace.foundIndex!]).toBe(target);
        expect(trace.totalSwaps).toBe(0);
        expect(trace.totalWrites).toBe(0);
        expect(trace.steps.some((s) => s.midIndex !== null)).toBe(true);
      }
    });

    it("returns not-found with logarithmic comparison count", () => {
      const arr = [1, 3, 5, 7, 9, 11, 13, 15];
      for (const target of [-1, 6, 99]) {
        const trace = generateAlgorithmTrace("binary", arr, target);
        expect(trace.foundIndex).toBeNull();
        expect(trace.totalComparisons).toBeLessThanOrEqual(4);
        expect(trace.steps[trace.steps.length - 1].operation).toBe("not-found");
      }
    });
  });
});
