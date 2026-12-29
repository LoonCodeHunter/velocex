import { batchSignals, signal, type ReadonlySignal, type Signal, type SignalListener, type Unsubscribe } from './signal.js';

export interface EffectOptions { readonly immediate?: boolean; }
export interface ReactiveEffect { readonly active: boolean; run(): void; dispose(): void; }
export interface WatchOptions<T> { readonly immediate?: boolean; readonly equals?: (a: T, b: T) => boolean; }
export interface Store<T extends object> extends ReadonlySignal<Readonly<T>> {
  set(value: T): void;
  update(updater: (current: Readonly<T>) => T): void;
  patch(patch: Partial<T>): void;
  dispose(): void;
}

const pendingEffects = new Set<() => void>();
let batchDepth = 0;
let flushing = false;

export function batch<T>(operation: () => T): T {
  if (typeof operation !== 'function') throw new TypeError('batch expects a function');
  batchDepth += 1;
  try { return batchSignals(operation); }
  finally { batchDepth -= 1; if (batchDepth === 0) flush(); }
}
export const transaction = batch;
function enqueue(operation: () => void): void { pendingEffects.add(operation); if (batchDepth === 0) flush(); }
function flush(): void {
  if (flushing) return;
  flushing = true;
  const errors: unknown[] = [];
  try {
    while (pendingEffects.size) {
      const work = [...pendingEffects]; pendingEffects.clear();
      for (const run of work) { try { run(); } catch (error) { errors.push(error); } }
    }
  } finally { flushing = false; }
  if (errors.length) throw new AggregateError(errors, 'One or more batched reactive effects failed');
}

export function effect(run: () => void, dependencies: readonly ReadonlySignal<unknown>[] = [], options: EffectOptions = {}): ReactiveEffect {
  if (typeof run !== 'function') throw new TypeError('effect expects a function');
  if (!Array.isArray(dependencies)) throw new TypeError('effect dependencies must be an array');
  let active = true;
  let scheduled = false;
  const execute = (): void => { if (!active) return; scheduled = false; run(); };
  const schedule = (): void => { if (!active || scheduled) return; scheduled = true; enqueue(execute); };
  const stops: Unsubscribe[] = [];
  for (const dependency of new Set(dependencies)) {
    if (!dependency || typeof dependency.subscribe !== 'function') throw new TypeError('effect dependencies must be subscribable');
    stops.push(dependency.subscribe(schedule));
  }
  if (options.immediate !== false) execute();
  return {
    get active() { return active; },
    run: execute,
    dispose() { if (!active) return; active = false; for (const stop of stops) stop(); }
  };
}

export function watch<T>(source: ReadonlySignal<T>, listener: (value: T, previous: T) => void, options: WatchOptions<T> = {}): Unsubscribe {
  if (!source || typeof source.subscribe !== 'function') throw new TypeError('watch source must be subscribable');
  if (typeof listener !== 'function') throw new TypeError('watch listener must be a function');
  const equals = options.equals ?? Object.is;
  let previous = source.value;
  if (options.immediate) listener(previous, previous);
  return source.subscribe(value => { const old = previous; if (equals(value, old)) return; previous = value; listener(value, old); });
}

export function readonly<T>(source: ReadonlySignal<T>): ReadonlySignal<T> {
  if (!source || typeof source.subscribe !== 'function') throw new TypeError('readonly expects a subscribable signal');
  return Object.freeze({ get value() { return source.value; }, subscribe: (listener: SignalListener<T>) => source.subscribe(listener) });
}
export function untrack<T>(read: () => T): T { if (typeof read !== 'function') throw new TypeError('untrack expects a function'); return read(); }
export function derive<T>(getter: () => T, dependencies: readonly ReadonlySignal<unknown>[]): ReadonlySignal<T> & { dispose(): void } {
  const value: Signal<T> = signal(getter());
  const stops = dependencies.map(dependency => dependency.subscribe(() => { value.value = getter(); }));
  let disposed = false;
  return {
    get value() { return value.value; },
    subscribe: listener => value.subscribe(listener),
    dispose() { if (disposed) return; disposed = true; for (const stop of stops) stop(); value.dispose(); }
  };
}
export function store<T extends object>(initial: T): Store<T> {
  if (initial === null || typeof initial !== 'object' || Array.isArray(initial)) throw new TypeError('store expects a plain object');
  const state = signal(Object.freeze({ ...initial }) as Readonly<T>);
  return {
    get value() { return state.value; },
    subscribe: listener => state.subscribe(listener),
    set(value) { if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('store value must be an object'); state.value = Object.freeze({ ...value }); },
    update(updater) { if (typeof updater !== 'function') throw new TypeError('store.update expects a function'); this.set(updater(state.value)); },
    patch(patch) { if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) throw new TypeError('store.patch expects an object'); state.value = Object.freeze({ ...state.value, ...patch }); },
    dispose() { state.dispose(); }
  };
}
export const createStore = store;
export function subscribe<T>(source: ReadonlySignal<T>, listener: SignalListener<T>): Unsubscribe { return source.subscribe(listener); }
export function unsubscribe(stop: Unsubscribe): void { if (typeof stop !== 'function') throw new TypeError('unsubscribe expects a cleanup function'); stop(); }
