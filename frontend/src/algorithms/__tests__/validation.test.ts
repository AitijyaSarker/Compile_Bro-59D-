import { describe, expect, it } from "vitest";
import {
  isArraySortedAscending,
  parseNumberArrayInput,
  parseTargetInput,
  validateBinarySearchArray,
} from "../validation";

describe("Algorithm Input Validation", () => {
  it("parses comma and space separated integers including negatives", () => {
    const res = parseNumberArrayInput(" 10, -3  5, 0, -42 ");
    expect(res).toEqual({ ok: true, value: [10, -3, 5, 0, -42] });
  });

  it("rejects empty input by default and allows it when allowEmpty=true", () => {
    const emptyErr = parseNumberArrayInput("   ");
    expect(emptyErr.ok).toBe(false);
    if (!emptyErr.ok) expect(emptyErr.code).toBe("EMPTY_INPUT");

    const emptyOk = parseNumberArrayInput("   ", { allowEmpty: true });
    expect(emptyOk).toEqual({ ok: true, value: [] });
  });

  it("rejects non-integer tokens and floating-point numbers", () => {
    const alpha = parseNumberArrayInput("1, abc, 3");
    expect(alpha.ok).toBe(false);
    if (!alpha.ok) expect(alpha.code).toBe("INVALID_NUMBER");

    const floatErr = parseNumberArrayInput("1, 2.5, 3");
    expect(floatErr.ok).toBe(false);
    if (!floatErr.ok) expect(floatErr.code).toBe("INVALID_NUMBER");
  });

  it("enforces maxLength and min/max value bounds", () => {
    const tooLarge = parseNumberArrayInput("1 2 3 4 5", { maxLength: 4 });
    expect(tooLarge.ok).toBe(false);
    if (!tooLarge.ok) expect(tooLarge.code).toBe("ARRAY_TOO_LARGE");

    const outOfRange = parseNumberArrayInput("10, 10000", { maxValue: 9999 });
    expect(outOfRange.ok).toBe(false);
    if (!outOfRange.ok) expect(outOfRange.code).toBe("VALUE_OUT_OF_RANGE");
  });

  it("validates target integers cleanly", () => {
    expect(parseTargetInput("-15")).toEqual({ ok: true, value: -15 });

    const emptyTarget = parseTargetInput("");
    expect(emptyTarget.ok).toBe(false);

    const badTarget = parseTargetInput("3.14");
    expect(badTarget.ok).toBe(false);
  });

  it("checks ascending sorted order for Binary Search", () => {
    expect(isArraySortedAscending([])).toBe(true);
    expect(isArraySortedAscending([5])).toBe(true);
    expect(isArraySortedAscending([-5, 0, 0, 12])).toBe(true);
    expect(isArraySortedAscending([1, 3, 2])).toBe(false);

    const unsorted = validateBinarySearchArray([5, 1, 9]);
    expect(unsorted.ok).toBe(false);
    if (!unsorted.ok) expect(unsorted.code).toBe("UNSORTED_ARRAY");

    const sorted = validateBinarySearchArray([1, 5, 9]);
    expect(sorted).toEqual({ ok: true, value: [1, 5, 9] });
  });
});
