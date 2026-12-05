import type { AlgorithmCategory, AlgorithmId, AlgorithmMetadata } from "./types";

const CATALOG_ENTRIES: readonly AlgorithmMetadata[] = Object.freeze([
  Object.freeze({
    id: "bubble",
    name: "Bubble Sort",
    category: "sorting",
    shortDescription:
      "Repeatedly compares adjacent pairs and swaps them if they are in the wrong order.",
    introduction:
      "Bubble Sort is an introductory comparison-based sorting algorithm. In each pass through the array, it checks neighboring elements side by side and swaps any pair where the left value is larger than the right value, causing larger numbers to 'bubble up' toward the end of the array.",
    howItWorks: Object.freeze([
      "Start at index 0 and compare each pair of adjacent elements (arr[j] and arr[j + 1]).",
      "If the left element is strictly greater than the right element, swap them.",
      "After the first full pass, the largest element reaches the last index and is confirmed sorted.",
      "Repeat passes over the remaining unsorted prefix, shrinking the boundary by one each time.",
      "If an entire pass completes with zero swaps, stop early because the array is already sorted.",
    ]),
    pseudocode: Object.freeze([
      "procedure bubbleSort(arr)",
      "  for pass = 0 to n - 2:",
      "    for j = 0 to n - 2 - pass:",
      "      if arr[j] > arr[j + 1]:",
      "        swap(arr[j], arr[j + 1])",
      "    end for",
      "    mark arr[n - 1 - pass] as sorted",
      "  end for",
      "  return arr",
    ]),
    timeComplexity: Object.freeze({
      best: "O(n)",
      average: "O(n²)",
      worst: "O(n²)",
    }),
    spaceComplexity: "O(1) auxiliary",
    stable: true,
    inPlace: true,
    requiresSortedInput: false,
    advantages: Object.freeze([
      "Very easy to understand, trace by hand, and implement.",
      "Can stop early in O(n) time when the input array is already sorted.",
      "Preserves the relative order of equal elements (stable) and uses constant extra memory.",
    ]),
    disadvantages: Object.freeze([
      "Very slow O(n²) average and worst-case performance on large datasets.",
      "Performs many redundant adjacent swaps compared to Selection or Insertion Sort.",
    ]),
    whenToUse:
      "Best used for teaching sorting fundamentals, visualizing passes, or checking nearly sorted tiny arrays where simplicity matters most.",
    example: Object.freeze({
      input: Object.freeze([5, 2, 8, 1]),
      output: "[1, 2, 5, 8]",
      walkthrough:
        "Pass 1 swaps (5, 2) -> [2, 5, 8, 1], skips (5, 8), then swaps (8, 1) -> [2, 5, 1, 8]. Pass 2 moves 5 after 1 -> [2, 1, 5, 8]. Pass 3 swaps (2, 1) -> [1, 2, 5, 8].",
    }),
    keyTakeaway:
      "Each pass bubbles the largest remaining element to the end using adjacent comparisons and swaps, with early exit if no swaps occur.",
  }),

  Object.freeze({
    id: "selection",
    name: "Selection Sort",
    category: "sorting",
    shortDescription:
      "Finds the smallest remaining element in each pass and swaps it into the next sorted position.",
    introduction:
      "Selection Sort divides the array into a growing sorted prefix on the left and an unsorted suffix on the right. Instead of swapping on every comparison like Bubble Sort, it scans the unsorted portion to select the minimum element and performs at most one swap per pass.",
    howItWorks: Object.freeze([
      "Start at position i and assume arr[i] is the smallest value (minIndex = i).",
      "Scan every element j from i + 1 to the end of the array.",
      "Whenever arr[j] is smaller than arr[minIndex], update minIndex = j.",
      "After scanning the unsorted part, if minIndex != i, swap arr[i] with arr[minIndex].",
      "Mark index i as sorted and repeat for i + 1 until only one element remains.",
    ]),
    pseudocode: Object.freeze([
      "procedure selectionSort(arr)",
      "  for i = 0 to n - 2:",
      "    minIndex = i",
      "    for j = i + 1 to n - 1:",
      "      if arr[j] < arr[minIndex]:",
      "        minIndex = j",
      "    if minIndex != i: swap(arr[i], arr[minIndex])",
      "    mark arr[i] as sorted",
      "  return arr",
    ]),
    timeComplexity: Object.freeze({
      best: "O(n²)",
      average: "O(n²)",
      worst: "O(n²)",
    }),
    spaceComplexity: "O(1) auxiliary",
    stable: false,
    inPlace: true,
    requiresSortedInput: false,
    advantages: Object.freeze([
      "Minimizes the number of swaps: performs at most n - 1 swaps total.",
      "Requires no extra memory beyond a few loop variables (O(1) space).",
      "Predictable runtime that is simple to trace step by step.",
    ]),
    disadvantages: Object.freeze([
      "Always takes O(n²) comparisons even if the array is already sorted.",
      "Standard in-place swaps can reorder equal elements (not stable).",
    ]),
    whenToUse:
      "Useful for small arrays or situations where writing/swapping elements in memory is expensive compared to reading/comparing.",
    example: Object.freeze({
      input: Object.freeze([7, 3, 9, 1]),
      output: "[1, 3, 7, 9]",
      walkthrough:
        "Pass 1 finds min 1 (index 3) and swaps with 7 -> [1, 3, 9, 7]. Pass 2 keeps min 3 at index 1. Pass 3 finds min 7 (index 3) and swaps with 9 -> [1, 3, 7, 9].",
    }),
    keyTakeaway:
      "Selection Sort scans to find the minimum element in the unsorted region and makes at most one swap per pass.",
  }),

  Object.freeze({
    id: "insertion",
    name: "Insertion Sort",
    category: "sorting",
    shortDescription:
      "Builds a sorted prefix one element at a time by holding a Key and shifting larger values right.",
    introduction:
      "Insertion Sort works much like sorting playing cards in your hand. It maintains a sorted left portion and an unsorted right portion, picking the next unsorted element as a held Key, shifting larger sorted elements right to make room, and inserting the Key into its proper spot.",
    howItWorks: Object.freeze([
      "Treat index 0 as an initial sorted portion of length 1.",
      "Pick arr[i] as the held Key value and start scanning backward from j = i - 1.",
      "Compare each element arr[j] in the sorted portion against the held Key.",
      "While arr[j] > Key, shift arr[j] one position right (arr[j + 1] = arr[j]) — these are array writes, not swaps.",
      "Once you reach index -1 or an element <= Key, insert the held Key into index j + 1.",
    ]),
    pseudocode: Object.freeze([
      "procedure insertionSort(arr)",
      "  for i = 1 to n - 1:",
      "    key = arr[i]; j = i - 1",
      "    while j >= 0:",
      "      if arr[j] > key:",
      "        arr[j + 1] = arr[j]; j = j - 1",
      "      else: break",
      "    arr[j + 1] = key",
      "  return arr",
    ]),
    timeComplexity: Object.freeze({
      best: "O(n)",
      average: "O(n²)",
      worst: "O(n²)",
    }),
    spaceComplexity: "O(1) auxiliary",
    stable: true,
    inPlace: true,
    requiresSortedInput: false,
    advantages: Object.freeze([
      "Very fast O(n) best-case time on already sorted or nearly sorted arrays.",
      "Stable, in-place (O(1) extra space), and works online as new elements arrive.",
      "Often outperforms O(n log n) algorithms on tiny arrays (for example, n <= 16).",
    ]),
    disadvantages: Object.freeze([
      "O(n²) comparisons and shifts on reverse-sorted or large random arrays.",
    ]),
    whenToUse:
      "Ideal for small datasets, nearly sorted data, or as the base-case helper inside hybrid sorting algorithms like Timsort.",
    example: Object.freeze({
      input: Object.freeze([5, 8, 3]),
      output: "[3, 5, 8]",
      walkthrough:
        "Key 8 stays after 5 -> [5, 8, 3]. Next, Key = 3: 8 > 3 shifts to index 2, 5 > 3 shifts to index 1, then Key 3 is inserted at index 0 -> [3, 5, 8].",
    }),
    keyTakeaway:
      "Insertion Sort holds one Key outside the array, shifts larger sorted elements right via writes, and inserts the Key cleanly.",
  }),

  Object.freeze({
    id: "merge",
    name: "Merge Sort",
    category: "sorting",
    shortDescription:
      "Recursively splits the array in half and merges sorted halves using temporary buffers.",
    introduction:
      "Merge Sort is a classic divide-and-conquer sorting algorithm. Rather than sorting the entire array at once, it splits the range in half recursively until single-element slices remain (which are trivially sorted), then merges pairs of sorted halves back into sorted order.",
    howItWorks: Object.freeze([
      "Divide: if the subarray [left..right] has more than 1 element, find mid = floor((left + right) / 2).",
      "Conquer: recursively sort the left half [left..mid] and the right half [mid + 1..right].",
      "Copy both sorted halves into temporary Left and Right auxiliary buffers.",
      "Compare the front values of Left and Right, writing the smaller value back into arr[k] (array writes, not swaps).",
      "Copy any leftover values from whichever temporary buffer still has elements remaining.",
    ]),
    pseudocode: Object.freeze([
      "procedure mergeSort(arr, left, right)",
      "  if left >= right: return",
      "  mid = floor((left + right) / 2)",
      "  mergeSort(arr, left, mid)",
      "  mergeSort(arr, mid + 1, right)",
      "  merge leftHalf and rightHalf into arr[left..right]:",
      "    compare leftHalf[i] and rightHalf[j]",
      "    arr[k] = smaller of leftHalf[i], rightHalf[j]",
      "    copy any remaining elements from leftHalf or rightHalf",
      "return arr",
    ]),
    timeComplexity: Object.freeze({
      best: "O(n log n)",
      average: "O(n log n)",
      worst: "O(n log n)",
    }),
    spaceComplexity: "O(n) auxiliary",
    stable: true,
    inPlace: false,
    requiresSortedInput: false,
    advantages: Object.freeze([
      "Guaranteed O(n log n) time complexity even in the worst case.",
      "Stable sort: equal elements maintain their original relative order.",
      "Well suited for large datasets and linked lists or external sorting.",
    ]),
    disadvantages: Object.freeze([
      "Requires O(n) auxiliary memory for temporary merge buffers (not in-place).",
      "Slightly higher memory allocation overhead than Quick Sort on small in-memory arrays.",
    ]),
    whenToUse:
      "Choose Merge Sort when you need guaranteed O(n log n) worst-case performance or stability and have O(n) extra memory available.",
    example: Object.freeze({
      input: Object.freeze([3, 8, 1, 2]),
      output: "[1, 2, 3, 8]",
      walkthrough:
        "Splits into [3, 8] and [1, 2] (each sorted after single-element splits), then merges Left [3, 8] and Right [1, 2] by writing 1, 2, 3, 8 into indices 0..3.",
    }),
    keyTakeaway:
      "Merge Sort guarantees O(n log n) time across all inputs by dividing in half and merging sorted buffers using O(n) auxiliary space.",
  }),

  Object.freeze({
    id: "quick",
    name: "Quick Sort",
    category: "sorting",
    shortDescription:
      "Partitions the array around a chosen pivot so smaller elements move left and larger move right.",
    introduction:
      "Quick Sort is a fast divide-and-conquer algorithm that works in place. It chooses one element as a pivot, rearranges (partitions) the subarray so all values less than or equal to the pivot sit to its left and larger values sit to its right, and then recursively sorts both sides.",
    howItWorks: Object.freeze([
      "Select a pivot element (this visualizer uses Lomuto partitioning with the rightmost element arr[high] as pivot).",
      "Scan j from low to high - 1, comparing each element with the pivot.",
      "Whenever arr[j] <= pivot, advance the smaller-element boundary i and swap arr[i] with arr[j].",
      "After the loop, swap the pivot into index i + 1 — the pivot is now in its final sorted position.",
      "Recursively partition the left subarray [low..p - 1] and right subarray [p + 1..high]; single-element subarrays are immediately sorted.",
    ]),
    pseudocode: Object.freeze([
      "procedure quickSort(arr, low, high)",
      "  if low < high:",
      "    p = partition(arr, low, high)",
      "    quickSort(arr, low, p - 1); quickSort(arr, p + 1, high)",
      "  pivot = arr[high]; i = low - 1",
      "  for j = low to high - 1: if arr[j] <= pivot:",
      "    i = i + 1; swap(arr[i], arr[j])",
      "  swap(arr[i + 1], arr[high])",
      "  mark pivot (or single element) as sorted",
      "return arr",
    ]),
    timeComplexity: Object.freeze({
      best: "O(n log n)",
      average: "O(n log n)",
      worst: "O(n²)",
    }),
    spaceComplexity: "O(log n) average stack (O(n) worst-case stack)",
    stable: false,
    inPlace: true,
    requiresSortedInput: false,
    advantages: Object.freeze([
      "Very fast O(n log n) average performance with low constant factors and good cache locality.",
      "Sorts in place without needing O(n) auxiliary merge buffers.",
    ]),
    disadvantages: Object.freeze([
      "Degrades to O(n²) worst-case time when pivots repeatedly produce unbalanced splits (such as already sorted arrays with a fixed end pivot).",
      "Standard Lomuto partitioning is not stable.",
    ]),
    whenToUse:
      "A top general-purpose choice for large in-memory arrays when average-case speed matters and stability is not required (often paired with randomized/median-of-three pivots in production).",
    example: Object.freeze({
      input: Object.freeze([3, 1, 2]),
      output: "[1, 2, 3]",
      walkthrough:
        "Pivot = 2 (index 2): 3 > 2 stays, 1 <= 2 swaps with 3 -> [1, 3, 2], then pivot 2 swaps into index 1 -> [1, 2, 3]. Left [1] and right [3] are single-element base cases.",
    }),
    keyTakeaway:
      "Quick Sort partitions around a pivot to sort in place in O(n log n) average time, though unbalanced pivots yield O(n²) worst case.",
  }),

  Object.freeze({
    id: "linear",
    name: "Linear Search",
    category: "searching",
    shortDescription:
      "Checks each element sequentially from start to finish until the target is found or the array ends.",
    introduction:
      "Linear Search (sequential search) is the simplest way to find a value in a list. Starting at index 0, it examines one element after another until it either matches the target value or reaches the end of the array.",
    howItWorks: Object.freeze([
      "Start at index i = 0.",
      "Compare arr[i] with the target value.",
      "If arr[i] equals target, stop immediately and return index i.",
      "Otherwise, mark index i as checked and move to i + 1.",
      "If you pass the last index without a match, report that the target was not found (-1).",
    ]),
    pseudocode: Object.freeze([
      "procedure linearSearch(arr, target)",
      "  for i = 0 to n - 1:",
      "    compare arr[i] with target",
      "    if arr[i] == target: return i",
      "  end for",
      "  return -1  // not found",
    ]),
    timeComplexity: Object.freeze({
      best: "O(1)",
      average: "O(n)",
      worst: "O(n)",
    }),
    spaceComplexity: "O(1) auxiliary",
    stable: null,
    inPlace: true,
    requiresSortedInput: false,
    advantages: Object.freeze([
      "Works on any array — sorted or unsorted.",
      "Requires zero preprocessing and O(1) extra memory.",
      "Always returns the first matching index when duplicates exist.",
    ]),
    disadvantages: Object.freeze([
      "Slow O(n) scaling on large arrays because every element may need to be checked.",
    ]),
    whenToUse:
      "Use Linear Search on unsorted arrays, small lists, or single one-off lookups where sorting the data first would cost more than scanning once.",
    example: Object.freeze({
      input: Object.freeze([4, 9, 2, 7]),
      target: 2,
      output: "Found at index 2",
      walkthrough:
        "Checks index 0 (4 != 2), index 1 (9 != 2), then index 2 (2 == 2) -> stops and returns index 2 after 3 comparisons.",
    }),
    keyTakeaway:
      "Linear Search works on unsorted data in O(n) time by checking elements sequentially from index 0.",
  }),

  Object.freeze({
    id: "binary",
    name: "Binary Search",
    category: "searching",
    shortDescription:
      "Halves a sorted search range on each step by comparing the target against the midpoint.",
    introduction:
      "Binary Search is a fast divide-and-conquer search algorithm that runs in logarithmic time. IMPORTANT: Binary Search requires the input array to be sorted in ascending order. By checking the middle element, it eliminates half of the remaining search space on every single comparison.",
    howItWorks: Object.freeze([
      "Verify that the array is sorted in ascending order; initialize low = 0 and high = n - 1.",
      "While low <= high, compute the midpoint index mid = floor((low + high) / 2).",
      "Compare arr[mid] with the target value.",
      "If arr[mid] == target, return mid immediately.",
      "If arr[mid] < target, discard the left half [low..mid] by setting low = mid + 1; otherwise discard the right half [mid..high] by setting high = mid - 1.",
      "If low > high, the search range is empty and the target is not in the array.",
    ]),
    pseudocode: Object.freeze([
      "procedure binarySearch(arr, target)   // requires sorted arr",
      "  low = 0; high = n - 1",
      "  while low <= high:",
      "    mid = floor((low + high) / 2); check arr[mid]",
      "    if arr[mid] == target: return mid",
      "    else if arr[mid] < target:",
      "      low = mid + 1   // discard left half",
      "    else: high = mid - 1   // discard right half",
      "  return -1  // not found",
    ]),
    timeComplexity: Object.freeze({
      best: "O(1)",
      average: "O(log n)",
      worst: "O(log n)",
    }),
    spaceComplexity: "O(1) auxiliary",
    stable: null,
    inPlace: true,
    requiresSortedInput: true,
    advantages: Object.freeze([
      "Extremely fast O(log n) worst-case lookup — searching 1,000,000 sorted elements takes at most ~20 comparisons.",
      "Iterative version uses only O(1) extra space.",
    ]),
    disadvantages: Object.freeze([
      "Requires the array to be sorted beforehand; produces incorrect results on unsorted input.",
      "Requires random index access (not efficient on standard singly linked lists).",
    ]),
    whenToUse:
      "Use Binary Search whenever your data is already sorted (or queried many times after sorting once) and fast O(log n) lookups are needed.",
    example: Object.freeze({
      input: Object.freeze([2, 5, 8, 12, 16, 23]),
      target: 16,
      output: "Found at index 4",
      walkthrough:
        "Range [0..5]: mid=2 (8 < 16) discards [0..2]. Range [3..5]: mid=4 (16 == 16) -> found at index 4 in just 2 comparisons.",
    }),
    keyTakeaway:
      "Binary Search requires sorted input and cuts the remaining search range in half at every step for O(log n) performance.",
  }),
]);

export const ALGORITHM_CATALOG: readonly AlgorithmMetadata[] = CATALOG_ENTRIES;

const CATALOG_BY_ID = new Map<string, AlgorithmMetadata>(
  CATALOG_ENTRIES.map((entry) => [entry.id, entry])
);

export function getAlgorithmById(id: string): AlgorithmMetadata | undefined {
  return CATALOG_BY_ID.get(id);
}

export function getAlgorithmsByCategory(
  category: AlgorithmCategory
): readonly AlgorithmMetadata[] {
  return CATALOG_ENTRIES.filter((entry) => entry.category === category);
}

export function getAllAlgorithmIds(): readonly AlgorithmId[] {
  return CATALOG_ENTRIES.map((entry) => entry.id);
}
