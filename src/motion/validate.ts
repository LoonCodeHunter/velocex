import type { MotionState } from './types.js';

export function validateMotionState(state: unknown): MotionState {
  if (state === null || typeof state !== 'object' || Array.isArray(state)) {
    throw new TypeError('Motion state must be a plain object');
  }

  const prototype = Object.getPrototypeOf(state) as object | null;
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError('Motion state must be a plain object');
  }

  for (const [property, value] of Object.entries(state)) {
    if (!property.trim()) throw new TypeError('Motion state property names must not be empty');
    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new TypeError(`Motion state property "${property}" must be a string or number`);
    }
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new RangeError(`Motion state property "${property}" must be finite`);
    }
  }

  return Object.freeze({ ...state });
}
