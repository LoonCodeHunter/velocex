import { clamp } from './math.js';
import { velo, type ReadonlySignal, type SignalListener, type Unsubscribe } from './signal.js';

export interface NumericRange {
  readonly min: number;
  readonly max: number;
}

export interface ConstrainedSignal extends ReadonlySignal<number> {
  dispose(): void;
}

/** Mirrors a numeric signal while keeping its value inside the supplied range. */
export function constrain(source: ReadonlySignal<number>, range: NumericRange): ConstrainedSignal {
  if (!source || typeof source.subscribe !== 'function') {
    throw new TypeError('constrain source must be a subscribable signal');
  }
  if (!range || typeof range !== 'object') throw new TypeError('constrain range is required');
  const { min, max } = range;
  const bounded = velo(clamp(source.value, min, max));
  const stop: Unsubscribe = source.subscribe(value => {
    bounded.value = clamp(value, min, max);
  });
  let disposed = false;

  return {
    get value(): number {
      return bounded.value;
    },
    subscribe(listener: SignalListener<number>): Unsubscribe {
      if (disposed) throw new Error('Constrained signal has been disposed');
      return bounded.subscribe(listener);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      stop();
      bounded.dispose();
    }
  };
}
