import type { MotionState } from './types.js';

export type VariationMap = Readonly<Record<string, MotionState>>;

export interface Variation<T extends VariationMap> {
  readonly states: Readonly<T>;
  get<K extends keyof T>(name: K): T[K];
  has(name: string): boolean;
  names(): Array<keyof T>;
}

const RESERVED_NAMES = new Set([
  'states', 'get', 'has', 'names', 'binding', 'then', '__proto__', 'prototype', 'constructor'
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value) as object | null;
  return prototype === Object.prototype || prototype === null;
}

function cloneMotionState(state: MotionState, name: string): MotionState {
  if (!isPlainRecord(state)) throw new TypeError(`Variation "${name}" must be a plain object`);
  const entries = Object.entries(state);
  for (const [key, value] of entries) {
    if (typeof value !== 'number' && typeof value !== 'string') {
      throw new TypeError(`Variation "${name}" property "${key}" must be a string or number`);
    }
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new RangeError(`Variation "${name}" property "${key}" must be finite`);
    }
  }
  return Object.freeze({ ...state });
}

/** Creates immutable, named motion descriptions. It does not execute animations. */
export function V<const T extends Record<string, MotionState>>(
  states: T
): Variation<T> & Readonly<T> {
  if (!isPlainRecord(states)) throw new TypeError('V() expects a plain object of named states');
  const names = Object.keys(states);
  for (const name of names) {
    if (RESERVED_NAMES.has(name)) throw new Error(`Reserved variation name: ${name}`);
  }

  const copied = Object.create(null) as Record<string, MotionState>;
  for (const name of names) copied[name] = cloneMotionState(states[name]!, name);
  const frozenStates = Object.freeze(copied) as Readonly<T>;

  const result = Object.create(null) as Record<string, unknown>;
  Object.defineProperties(result, {
    states: { enumerable: true, value: frozenStates },
    get: {
      enumerable: false,
      value: (name: keyof T): T[keyof T] => {
        if (!Object.hasOwn(frozenStates, name)) throw new RangeError(`Unknown variation: ${String(name)}`);
        return frozenStates[name] as T[keyof T];
      }
    },
    has: { enumerable: false, value: (name: string): boolean => Object.hasOwn(frozenStates, name) },
    names: { enumerable: false, value: (): Array<keyof T> => Object.keys(frozenStates) as Array<keyof T> }
  });
  for (const name of names) {
    Object.defineProperty(result, name, {
      enumerable: true,
      configurable: false,
      writable: false,
      value: frozenStates[name]
    });
  }
  return Object.freeze(result) as Variation<T> & Readonly<T>;
}
