import { getAlgorithmById } from "../algorithms/catalog";
import type { Challenge } from "./types";

const bubbleMeta = getAlgorithmById("bubble")!;
const selectionMeta = getAlgorithmById("selection")!;
const insertionMeta = getAlgorithmById("insertion")!;
const mergeMeta = getAlgorithmById("merge")!;
const quickMeta = getAlgorithmById("quick")!;
const linearMeta = getAlgorithmById("linear")!;
const binaryMeta = getAlgorithmById("binary")!;

export const CHALLENGES: readonly Challenge[] = Object.freeze([
  // --- BEGINNER (4) ---
  {
    id: "beg-bubble-best-case",
    title: "Bubble Sort Best Case",
    difficulty: "beginner",
    kind: "complexity_quiz",
    algorithmId: "bubble",
    prompt: "What is the best-case time complexity of Bubble Sort when the input array is already sorted?",
    options: ["O(1)", bubbleMeta.timeComplexity.best, "O(n log n)", bubbleMeta.timeComplexity.worst],
    correctAnswer: bubbleMeta.timeComplexity.best,
    xpReward: 50,
    gemReward: 10,
    tips: [
      "Think about what happens when an entire pass finishes with zero swaps.",
      "Early-exit Bubble Sort only needs one pass over n elements.",
    ],
    explanation: `Bubble Sort detects an already-sorted array in one pass (${bubbleMeta.timeComplexity.best}).`,
  },
  {
    id: "beg-linear-search-index",
    title: "Linear Search Target Index",
    difficulty: "beginner",
    kind: "trace_output",
    algorithmId: "linear",
    prompt: "Given arr = [12, 5, 8, 21, 5] and target = 8, what index does Linear Search return?",
    input: [12, 5, 8, 21, 5],
    target: 8,
    options: ["0", "1", "2", "3"],
    correctAnswer: "2",
    xpReward: 50,
    gemReward: 10,
    tips: [
      "Linear Search checks elements from index 0 upwards.",
      "Index 0 is 12, index 1 is 5, index 2 is 8.",
    ],
    explanation: "Linear Search inspects indices 0, 1, and 2, finding 8 at index 2.",
  },
  {
    id: "beg-selection-first-swap",
    title: "Selection Sort First Pass",
    difficulty: "beginner",
    kind: "predict_step",
    algorithmId: "selection",
    prompt: "In Selection Sort on [29, 10, 14, 37, 13], which value is placed at index 0 after the first pass?",
    input: [29, 10, 14, 37, 13],
    options: ["29", "10", "13", "14"],
    correctAnswer: "10",
    xpReward: 50,
    gemReward: 10,
    tips: [
      "Selection Sort scans the unsorted region for the minimum value.",
      "The smallest element in [29, 10, 14, 37, 13] is 10.",
    ],
    explanation: "Selection Sort finds the minimum (10) and swaps it into index 0.",
  },
  {
    id: "beg-insertion-stability",
    title: "Insertion Sort Stability",
    difficulty: "beginner",
    kind: "complexity_quiz",
    algorithmId: "insertion",
    prompt: "Is Insertion Sort a stable sorting algorithm, and what is its auxiliary space complexity?",
    options: [
      `Stable, ${insertionMeta.spaceComplexity}`,
      "Unstable, O(1) auxiliary",
      "Stable, O(n) auxiliary",
      "Unstable, O(log n) auxiliary",
    ],
    correctAnswer: `Stable, ${insertionMeta.spaceComplexity}`,
    xpReward: 50,
    gemReward: 10,
    tips: [
      "Insertion Sort only shifts elements strictly greater than the key.",
      "It sorts in-place without allocating a second array.",
    ],
    explanation: `Insertion Sort is ${insertionMeta.stable ? "stable" : "unstable"} and uses ${insertionMeta.spaceComplexity}.`,
  },

  // --- INTERMEDIATE (4) ---
  {
    id: "int-binary-search-mid",
    title: "Binary Search First Midpoint",
    difficulty: "intermediate",
    kind: "predict_step",
    algorithmId: "binary",
    prompt: "For sorted arr = [3, 7, 11, 15, 19, 23, 27] with low = 0 and high = 6, what is the first midpoint index checked?",
    input: [3, 7, 11, 15, 19, 23, 27],
    target: 23,
    options: ["2", "3", "4", "5"],
    correctAnswer: "3",
    xpReward: 100,
    gemReward: 20,
    tips: [
      "Midpoint is computed as Math.floor((low + high) / 2).",
      "(0 + 6) / 2 = 3, which holds value 15.",
    ],
    explanation: "With low = 0 and high = 6, mid = Math.floor((0 + 6) / 2) = 3.",
  },
  {
    id: "int-merge-space",
    title: "Merge Sort Space & Worst Case",
    difficulty: "intermediate",
    kind: "complexity_quiz",
    algorithmId: "merge",
    prompt: "What are Merge Sort's worst-case time complexity and auxiliary space complexity?",
    options: [
      `${mergeMeta.timeComplexity.worst}, ${mergeMeta.spaceComplexity}`,
      "O(n²), O(1) auxiliary",
      "O(n log n), O(1) auxiliary",
      "O(n), O(n) auxiliary",
    ],
    correctAnswer: `${mergeMeta.timeComplexity.worst}, ${mergeMeta.spaceComplexity}`,
    xpReward: 100,
    gemReward: 20,
    tips: [
      "Merge Sort always splits the array in half regardless of input order.",
      "Merging two sorted halves requires a temporary buffer.",
    ],
    explanation: `Merge Sort guarantees ${mergeMeta.timeComplexity.worst} time and uses ${mergeMeta.spaceComplexity}.`,
  },
  {
    id: "int-bubble-swap-count",
    title: "Bubble Sort Swap Count",
    difficulty: "intermediate",
    kind: "trace_output",
    algorithmId: "bubble",
    prompt: "How many total swaps does Bubble Sort perform on [3, 1, 2]?",
    input: [3, 1, 2],
    options: ["1", "2", "3", "4"],
    correctAnswer: "2",
    xpReward: 100,
    gemReward: 20,
    tips: [
      "Pass 1: (3,1) -> swap to [1,3,2], then (3,2) -> swap to [1,2,3].",
      "Pass 2: (1,2) -> no swap, early exit!",
    ],
    explanation: "Bubble Sort swaps (3,1) and (3,2) in pass 1, then exits early in pass 2: 2 swaps total.",
  },
  {
    id: "int-selection-comparisons",
    title: "Selection Sort Comparisons",
    difficulty: "intermediate",
    kind: "trace_output",
    algorithmId: "selection",
    prompt: "For an array of length 5, how many comparisons does Selection Sort always perform?",
    input: [5, 4, 3, 2, 1],
    options: ["5", "10", "15", "20"],
    correctAnswer: "10",
    xpReward: 100,
    gemReward: 20,
    tips: [
      "Selection Sort performs (n - 1) + (n - 2) + ... + 1 comparisons.",
      "For n = 5: 4 + 3 + 2 + 1 = 10.",
    ],
    explanation: `Selection Sort always performs n(n - 1)/2 comparisons (${selectionMeta.timeComplexity.best} best and worst).`,
  },

  // --- ADVANCED (4) ---
  {
    id: "adv-quick-worst-case",
    title: "Quick Sort Worst-Case Trigger",
    difficulty: "advanced",
    kind: "complexity_quiz",
    algorithmId: "quick",
    prompt: "When using the last element as pivot, what is Quick Sort's worst-case time complexity on an already sorted array?",
    options: [
      quickMeta.timeComplexity.best,
      quickMeta.timeComplexity.worst,
      "O(n)",
      "O(log n)",
    ],
    correctAnswer: quickMeta.timeComplexity.worst,
    xpReward: 175,
    gemReward: 35,
    tips: [
      "If the pivot is always the largest element, partitions are size n-1 and 0.",
      "Unbalanced partitions degrade Quick Sort from O(n log n) to quadratic.",
    ],
    explanation: `Lomuto partition with last-element pivot on sorted input degrades Quick Sort to ${quickMeta.timeComplexity.worst}.`,
  },
  {
    id: "adv-binary-requirement",
    title: "Binary Search Precondition",
    difficulty: "advanced",
    kind: "complexity_quiz",
    algorithmId: "binary",
    prompt: "Why does Binary Search achieve O(log n) worst-case time while Linear Search takes O(n)?",
    options: [
      "Binary Search requires sorted input and halves the search space each step",
      "Binary Search uses a hash table internally",
      "Binary Search sorts the array in O(1) before searching",
      "Linear Search cannot handle negative numbers",
    ],
    correctAnswer: "Binary Search requires sorted input and halves the search space each step",
    xpReward: 175,
    gemReward: 35,
    tips: [
      `Check requiresSortedInput: ${binaryMeta.requiresSortedInput} vs ${linearMeta.requiresSortedInput}.`,
      "Comparing against the midpoint eliminates half of the remaining elements.",
    ],
    explanation: `Binary Search relies on sorted order to discard half the range each step (${binaryMeta.timeComplexity.worst}).`,
  },
  {
    id: "adv-insertion-writes",
    title: "Insertion Sort Reverse-Sorted Shifts",
    difficulty: "advanced",
    kind: "trace_output",
    algorithmId: "insertion",
    prompt: "On reverse-sorted [4, 3, 2, 1], how many element shifts (excluding placing the key) occur in total?",
    input: [4, 3, 2, 1],
    options: ["3", "4", "6", "10"],
    correctAnswer: "6",
    xpReward: 175,
    gemReward: 35,
    tips: [
      "Key 3 shifts 4 (1 shift); key 2 shifts 4, 3 (2 shifts); key 1 shifts 4, 3, 2 (3 shifts).",
      "1 + 2 + 3 = 6 shifts.",
    ],
    explanation: "Reverse-sorted input triggers maximum shifts: 1 + 2 + 3 = 6 shifts.",
  },
  {
    id: "adv-quick-space",
    title: "Quick Sort Space Complexity",
    difficulty: "advanced",
    kind: "complexity_quiz",
    algorithmId: "quick",
    prompt: "What is Quick Sort's average auxiliary space complexity due to recursion stack frames?",
    options: [
      "O(1) auxiliary",
      quickMeta.spaceComplexity,
      "O(n²) auxiliary",
      "O(n log n) auxiliary",
    ],
    correctAnswer: quickMeta.spaceComplexity,
    xpReward: 175,
    gemReward: 35,
    tips: [
      "Quick Sort partitions in-place, but recursive calls use call-stack memory.",
      "Balanced partitions have recursion depth O(log n).",
    ],
    explanation: `In-place Quick Sort uses ${quickMeta.spaceComplexity} on average for recursion.`,
  },
]);

export function getChallengeById(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}
