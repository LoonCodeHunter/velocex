import { V } from '../motion/variation.js';
export { V } from '../motion/variation.js';
export type { Variation, VariationMap } from '../motion/variation.js';
export function variation<T extends Record<string, Readonly<Record<string, string | number>>>>(states: T) { return V(states); }
export const variants = variation;
export const createVariation = variation;
export function mergeVariations<T extends Record<string, Readonly<Record<string, string | number>>>, U extends Record<string, Readonly<Record<string, string | number>>>>(left: T, right: U) { return V({ ...left, ...right } as T & U); }
export function resolveVariation<T extends Record<string, Readonly<Record<string, string | number>>>>(value: ReturnType<typeof V<T>>, name: keyof T) { return value.get(name); }
export function applyVariation<T extends Record<string, Readonly<Record<string, string | number>>>>(value: ReturnType<typeof V<T>>, name: keyof T) { return value.get(name); }
