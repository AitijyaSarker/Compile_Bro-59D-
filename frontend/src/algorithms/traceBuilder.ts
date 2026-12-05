import type {
  AlgorithmCategory,
  AlgorithmId,
  AlgorithmStep,
  AlgorithmTrace,
  StepAuxValue,
  StepOperation,
} from "./types";

const EMPTY_NUMS: readonly number[] = Object.freeze([]);
const EMPTY_AUX: readonly StepAuxValue[] = Object.freeze([]);

export interface StepEmitInput {
  operation: StepOperation;
  explanation: string;
  pseudocodeLine?: number | null;
  activeIndices?: readonly number[];
  comparedIndices?: readonly number[];
  swappedIndices?: readonly number[];
  writtenIndices?: readonly number[];
  pivotIndex?: number | null;
  subarrayRange?: readonly [number, number] | null;
  auxValues?: readonly StepAuxValue[];
  searchRange?: readonly [number, number] | null;
  midIndex?: number | null;
  foundIndex?: number | null;
}

/**
 * Helper used by all deterministic step generators.
 * Reuses unmodified frozen array/sorted/checked snapshot references across
 * read-only steps (compare/select/check/narrow) to minimize trace memory.
 */
export class TraceRecorder {
  private readonly algorithmId: AlgorithmId;
  private readonly category: AlgorithmCategory;
  private readonly initialArray: readonly number[];
  private readonly target: number | null;

  private readonly working: number[];
  private currentArraySnapshot: readonly number[];
  private currentSortedSnapshot: readonly number[] = EMPTY_NUMS;
  private currentCheckedSnapshot: readonly number[] = EMPTY_NUMS;

  private readonly sortedSet = new Set<number>();
  private readonly checkedSet = new Set<number>();
  private readonly steps: AlgorithmStep[] = [];

  private comparisons = 0;
  private swaps = 0;
  private writes = 0;
  private foundIndex: number | null = null;

  constructor(
    algorithmId: AlgorithmId,
    category: AlgorithmCategory,
    input: readonly number[],
    target: number | null = null
  ) {
    this.algorithmId = algorithmId;
    this.category = category;
    this.initialArray = Object.freeze([...input]);
    this.target = target;
    this.working = [...input];
    this.currentArraySnapshot = this.initialArray;
  }

  get length(): number {
    return this.working.length;
  }

  get values(): readonly number[] {
    return this.working;
  }

  at(index: number): number {
    return this.working[index];
  }

  incComparisons(delta = 1): void {
    this.comparisons += delta;
  }

  swap(i: number, j: number): void {
    if (i === j) return;
    const tmp = this.working[i];
    this.working[i] = this.working[j];
    this.working[j] = tmp;
    this.swaps += 1;
    this.writes += 2;
    this.currentArraySnapshot = Object.freeze([...this.working]);
  }

  write(index: number, value: number): void {
    this.working[index] = value;
    this.writes += 1;
    this.currentArraySnapshot = Object.freeze([...this.working]);
  }

  markSorted(...indices: number[]): boolean {
    let changed = false;
    for (const idx of indices) {
      if (!this.sortedSet.has(idx)) {
        this.sortedSet.add(idx);
        changed = true;
      }
    }
    if (changed) {
      this.currentSortedSnapshot = Object.freeze(
        Array.from(this.sortedSet).sort((a, b) => a - b)
      );
    }
    return changed;
  }

  markAllSorted(): void {
    const all = Array.from({ length: this.working.length }, (_, i) => i);
    this.markSorted(...all);
  }

  markChecked(...indices: number[]): void {
    let changed = false;
    for (const idx of indices) {
      if (!this.checkedSet.has(idx)) {
        this.checkedSet.add(idx);
        changed = true;
      }
    }
    if (changed) {
      this.currentCheckedSnapshot = Object.freeze(
        Array.from(this.checkedSet).sort((a, b) => a - b)
      );
    }
  }

  setFound(index: number | null): void {
    this.foundIndex = index;
  }

  emit(input: StepEmitInput): void {
    const step: AlgorithmStep = Object.freeze({
      stepNumber: this.steps.length,
      array: this.currentArraySnapshot,
      operation: input.operation,
      explanation: input.explanation,
      pseudocodeLine: input.pseudocodeLine ?? null,
      comparisons: this.comparisons,
      swaps: this.swaps,
      writes: this.writes,
      activeIndices: input.activeIndices ? Object.freeze([...input.activeIndices]) : EMPTY_NUMS,
      comparedIndices: input.comparedIndices
        ? Object.freeze([...input.comparedIndices])
        : EMPTY_NUMS,
      swappedIndices: input.swappedIndices ? Object.freeze([...input.swappedIndices]) : EMPTY_NUMS,
      writtenIndices: input.writtenIndices ? Object.freeze([...input.writtenIndices]) : EMPTY_NUMS,
      sortedIndices: this.currentSortedSnapshot,
      pivotIndex: input.pivotIndex ?? null,
      subarrayRange: input.subarrayRange
        ? (Object.freeze([input.subarrayRange[0], input.subarrayRange[1]]) as readonly [
            number,
            number,
          ])
        : null,
      auxValues: input.auxValues
        ? Object.freeze(input.auxValues.map((item) => Object.freeze({ ...item })))
        : EMPTY_AUX,
      searchRange: input.searchRange
        ? (Object.freeze([input.searchRange[0], input.searchRange[1]]) as readonly [
            number,
            number,
          ])
        : null,
      midIndex: input.midIndex ?? null,
      checkedIndices: this.currentCheckedSnapshot,
      foundIndex: input.foundIndex ?? null,
    });
    this.steps.push(step);
  }

  finalize(): AlgorithmTrace {
    return Object.freeze({
      algorithmId: this.algorithmId,
      category: this.category,
      initialArray: this.initialArray,
      target: this.target,
      steps: Object.freeze([...this.steps]),
      finalArray: this.currentArraySnapshot,
      foundIndex: this.foundIndex,
      totalComparisons: this.comparisons,
      totalSwaps: this.swaps,
      totalWrites: this.writes,
    });
  }
}
