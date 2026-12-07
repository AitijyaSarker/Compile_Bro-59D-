export type AlgorithmCategory = "sorting" | "searching";

export type SortingAlgorithmId =
  | "bubble"
  | "selection"
  | "insertion"
  | "merge"
  | "quick";

export type SearchingAlgorithmId = "linear" | "binary";

export type AlgorithmId = SortingAlgorithmId | SearchingAlgorithmId;

/**
 * Semantic operation tag for each trace step:
 * - init: initial state before comparisons/mutations
 * - select: selecting a candidate/key/pass index
 * - compare: comparing two indices or an index against target
 * - swap: exchanging two distinct array elements (swaps += 1, writes += 2)
 * - write: writing/assigning a value to a single index (writes += 1, swaps unchanged)
 * - pivot: selecting a pivot element (Quick Sort)
 * - partition: highlighting active subarray partition bounds
 * - sorted: confirming one or more indices are in final sorted position
 * - check: probing an array element in a search algorithm
 * - narrow: discarding half of the search space (Binary Search)
 * - found: target located at foundIndex
 * - not-found: search space exhausted without finding target
 * - complete: final completion state
 */
export type StepOperation =
  | "init"
  | "select"
  | "compare"
  | "swap"
  | "write"
  | "pivot"
  | "partition"
  | "sorted"
  | "check"
  | "narrow"
  | "found"
  | "not-found"
  | "complete";

export interface StepAuxValue {
  readonly label: string;
  readonly value: number;
}

/**
 * Consistent immutable step snapshot emitted by every algorithm generator.
 * Counter invariants:
 * - comparisons: cumulative element-to-element or element-to-target comparisons
 * - swaps: cumulative two-element exchanges (0 for Merge Sort, Insertion Sort, and Searching)
 * - writes: cumulative array-slot assignments (2 per swap, 1 per direct overwrite/shift/insert, 0 for Searching)
 */
export interface AlgorithmStep {
  readonly stepNumber: number;
  readonly array: readonly number[];
  readonly operation: StepOperation;
  readonly explanation: string;
  readonly pseudocodeLine: number | null;
  readonly comparisons: number;
  readonly swaps: number;
  readonly writes: number;

  readonly activeIndices: readonly number[];
  readonly comparedIndices: readonly number[];
  readonly swappedIndices: readonly number[];
  readonly writtenIndices: readonly number[];
  readonly sortedIndices: readonly number[];

  readonly pivotIndex: number | null;
  readonly subarrayRange: readonly [number, number] | null;
  readonly auxValues: readonly StepAuxValue[];

  readonly searchRange: readonly [number, number] | null;
  readonly midIndex: number | null;
  readonly checkedIndices: readonly number[];
  readonly foundIndex: number | null;
}

export interface AlgorithmTrace {
  readonly algorithmId: AlgorithmId;
  readonly category: AlgorithmCategory;
  readonly initialArray: readonly number[];
  readonly target: number | null;
  readonly steps: readonly AlgorithmStep[];
  readonly finalArray: readonly number[];
  readonly foundIndex: number | null;
  readonly totalComparisons: number;
  readonly totalSwaps: number;
  readonly totalWrites: number;
}

export interface TimeComplexitySpec {
  readonly best: string;
  readonly average: string;
  readonly worst: string;
}

export interface AlgorithmExample {
  readonly input: readonly number[];
  readonly target?: number;
  readonly output: string;
  readonly walkthrough: string;
}

export interface AlgorithmMetadata {
  readonly id: AlgorithmId;
  readonly name: string;
  readonly category: AlgorithmCategory;
  readonly shortDescription: string;
  readonly introduction: string;
  readonly howItWorks: readonly string[];
  readonly pseudocode: readonly string[];
  readonly timeComplexity: TimeComplexitySpec;
  readonly spaceComplexity: string;
  readonly stable: boolean | null;
  readonly inPlace: boolean | null;
  readonly requiresSortedInput: boolean;
  readonly advantages: readonly string[];
  readonly disadvantages: readonly string[];
  readonly whenToUse: string;
  readonly example: AlgorithmExample;
  readonly keyTakeaway: string;
}
