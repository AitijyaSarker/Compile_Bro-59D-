import { generateBinarySearchSteps } from "./searching/binarySearch";
import { generateLinearSearchSteps } from "./searching/linearSearch";
import { generateBubbleSortSteps } from "./sorting/bubbleSort";
import { generateInsertionSortSteps } from "./sorting/insertionSort";
import { generateMergeSortSteps } from "./sorting/mergeSort";
import { generateQuickSortSteps } from "./sorting/quickSort";
import { generateSelectionSortSteps } from "./sorting/selectionSort";
import type { AlgorithmId, AlgorithmTrace } from "./types";

export * from "./types";
export * from "./validation";
export * from "./catalog";
export { BinarySearchUnsortedError } from "./searching/binarySearch";

export function generateAlgorithmTrace(
  algorithmId: AlgorithmId,
  input: readonly number[],
  target?: number
): AlgorithmTrace {
  switch (algorithmId) {
    case "bubble":
      return generateBubbleSortSteps(input);
    case "selection":
      return generateSelectionSortSteps(input);
    case "insertion":
      return generateInsertionSortSteps(input);
    case "merge":
      return generateMergeSortSteps(input);
    case "quick":
      return generateQuickSortSteps(input);
    case "linear":
      if (target === undefined || !Number.isFinite(target)) {
        throw new Error("Linear Search requires a valid numeric target.");
      }
      return generateLinearSearchSteps(input, target);
    case "binary":
      if (target === undefined || !Number.isFinite(target)) {
        throw new Error("Binary Search requires a valid numeric target.");
      }
      return generateBinarySearchSteps(input, target);
  }
}
