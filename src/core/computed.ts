import { velo, type ReadonlySignal, type SignalListener, type Unsubscribe } from './signal.js';

export interface ComputedSignal<T> extends ReadonlySignal<T> {
  /** Detaches every dependency subscription. Calling dispose more than once is safe. */
  dispose(): void;
}

/**
 * Derives a read-only value from an explicit list of signal dependencies.
 * The getter should be pure: mutate dependencies outside the getter.
 */
export function computed<T>(
  getter: () => T,
  dependencies: readonly ReadonlySignal<unknown>[]
): ComputedSignal<T> {
  if (typeof getter !== 'function') throw new TypeError('computed getter must be a function');
  if (!Array.isArray(dependencies)) throw new TypeError('computed dependencies must be an array');

  const output = velo(getter());
  const stops: Unsubscribe[] = [];
  let disposed = false;

  try {
    for (const dependency of new Set(dependencies)) {
      if (!dependency || typeof dependency.subscribe !== 'function') {
        throw new TypeError('Every computed dependency must be subscribable');
      }
      stops.push(dependency.subscribe(() => {
        if (!disposed) output.value = getter();
      }));
    }
  } catch (error) {
    for (const stop of stops) stop();
    output.dispose();
    throw error;
  }

  return {
    get value(): T {
      return output.value;
    },
    subscribe(listener: SignalListener<T>): Unsubscribe {
      if (disposed) throw new Error('Computed signal has been disposed');
      return output.subscribe(listener);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const stop of stops) stop();
      output.dispose();
    }
  };
}
