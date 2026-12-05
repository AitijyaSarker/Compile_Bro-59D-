export const DEFAULT_MAX_ARRAY_LENGTH = 24;
export const DEFAULT_MIN_VALUE = -9999;
export const DEFAULT_MAX_VALUE = 9999;

export interface ValidationSuccess<T> {
  ok: true;
  value: T;
}

export interface ValidationFailure {
  ok: false;
  error: string;
  code:
    | "EMPTY_INPUT"
    | "INVALID_NUMBER"
    | "ARRAY_TOO_LARGE"
    | "VALUE_OUT_OF_RANGE"
    | "UNSORTED_ARRAY";
}

export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

export interface ArrayValidationOptions {
  allowEmpty?: boolean;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
}

export function isArraySortedAscending(arr: readonly number[]): boolean {
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < arr[i - 1]) return false;
  }
  return true;
}

export function parseNumberArrayInput(
  raw: string,
  options: ArrayValidationOptions = {}
): ValidationResult<number[]> {
  const allowEmpty = options.allowEmpty ?? false;
  const maxLength = options.maxLength ?? DEFAULT_MAX_ARRAY_LENGTH;
  const minValue = options.minValue ?? DEFAULT_MIN_VALUE;
  const maxValue = options.maxValue ?? DEFAULT_MAX_VALUE;

  const trimmed = raw.trim();
  if (!trimmed) {
    if (allowEmpty) return { ok: true, value: [] };
    return {
      ok: false,
      code: "EMPTY_INPUT",
      error: "Please enter at least one integer (for example: 8, 3, 12, 5).",
    };
  }

  const tokens = trimmed.split(/[\s,]+/).filter((t) => t.length > 0);
  if (tokens.length > maxLength) {
    return {
      ok: false,
      code: "ARRAY_TOO_LARGE",
      error: `Too many elements (${tokens.length}). Maximum allowed is ${maxLength} elements.`,
    };
  }

  const parsed: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!/^-?\d+$/.test(token)) {
      return {
        ok: false,
        code: "INVALID_NUMBER",
        error: `Invalid integer '${token}' at position ${i + 1}. Only whole numbers are allowed.`,
      };
    }
    const num = Number(token);
    if (!Number.isSafeInteger(num) || num < minValue || num > maxValue) {
      return {
        ok: false,
        code: "VALUE_OUT_OF_RANGE",
        error: `Value ${token} at position ${i + 1} must be between ${minValue} and ${maxValue}.`,
      };
    }
    parsed.push(num);
  }

  return { ok: true, value: parsed };
}

export function parseTargetInput(
  raw: string,
  minValue = DEFAULT_MIN_VALUE,
  maxValue = DEFAULT_MAX_VALUE
): ValidationResult<number> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: "EMPTY_INPUT",
      error: "Please enter a target integer to search for.",
    };
  }
  if (!/^-?\d+$/.test(trimmed)) {
    return {
      ok: false,
      code: "INVALID_NUMBER",
      error: `Invalid target '${trimmed}'. Enter a whole number.`,
    };
  }
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < minValue || num > maxValue) {
    return {
      ok: false,
      code: "VALUE_OUT_OF_RANGE",
      error: `Target ${trimmed} must be between ${minValue} and ${maxValue}.`,
    };
  }
  return { ok: true, value: num };
}

export function validateBinarySearchArray(arr: readonly number[]): ValidationResult<number[]> {
  if (!isArraySortedAscending(arr)) {
    return {
      ok: false,
      code: "UNSORTED_ARRAY",
      error:
        "Binary Search requires the input array to be sorted in ascending order. Sort the array first before running Binary Search.",
    };
  }
  return { ok: true, value: [...arr] };
}
