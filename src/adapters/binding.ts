import { V, type Variation, type VariationMap } from '../motion/variation.js';
import type { MotionState } from '../motion/types.js';

export interface BindingOptions {
  readonly kind?: string;
  readonly name?: string;
  readonly capabilities?: readonly string[];
}

export interface BindingDescriptor<TFunction extends Function = Function> {
  readonly kind: string;
  readonly name: string;
  readonly original: TFunction;
  readonly capabilities: readonly string[];
  bind<TNext extends Function>(original: TNext, options?: BindingOptions): BindingDescriptor<TNext>;
  adapt<TNext extends Function>(original: TNext, options?: BindingOptions): BindingDescriptor<TNext>;
  V<const T extends Record<string, MotionState>>(
    states: T
  ): Variation<T> & Readonly<T> & { readonly binding: BindingDescriptor<TFunction> };
}

/**
 * Associates metadata with an external function without executing it.
 * Use `adapt` as the more explicit alias when native Function.bind may confuse.
 */
export function bind<TFunction extends Function>(
  original: TFunction,
  options: BindingOptions = {}
): BindingDescriptor<TFunction> {
  if (typeof original !== 'function') throw new TypeError('bind() expects a function');
  const kind = options.kind ?? 'function';
  const name = options.name ?? original.name ?? '';
  const capabilities = options.capabilities ?? [];
  if (typeof kind !== 'string' || kind.trim() === '') throw new TypeError('Binding kind must be a non-empty string');
  if (typeof name !== 'string') throw new TypeError('Binding name must be a string');
  if (!Array.isArray(capabilities) || capabilities.some(value => typeof value !== 'string' || value.trim() === '')) {
    throw new TypeError('Binding capabilities must be non-empty strings');
  }

  let descriptor: BindingDescriptor<TFunction>;
  descriptor = Object.freeze({
    kind,
    name,
    original,
    capabilities: Object.freeze([...capabilities]),
    bind: <TNext extends Function>(next: TNext, nextOptions: BindingOptions = {}) => bind(next, nextOptions),
    adapt: <TNext extends Function>(next: TNext, nextOptions: BindingOptions = {}) => bind(next, nextOptions),
    V<const T extends Record<string, MotionState>>(states: T) {
      const variation = V(states);
      const bound = Object.create(null) as object;
      Object.defineProperties(bound, Object.getOwnPropertyDescriptors(variation));
      Object.defineProperty(bound, 'binding', { enumerable: true, value: descriptor });
      return Object.freeze(bound) as
        Variation<T> & Readonly<T> & { readonly binding: BindingDescriptor<TFunction> };
    }
  });
  return descriptor;
}

/** Explicitly named alias for metadata binding. It does not behave like Function.prototype.bind. */
export const adapt = bind;

export type { VariationMap };
