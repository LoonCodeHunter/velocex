export type Unsubscribe = () => void;
export type SignalListener<T> = (value: T) => void;

let notificationBatchDepth = 0;
const deferredNotifications = new Set<() => void>();

/** Defers signal listener delivery until the outermost batch completes. */
export function batchSignals<T>(operation: () => T): T {
  if (typeof operation !== 'function') throw new TypeError('batchSignals expects a function');
  notificationBatchDepth += 1;
  try { return operation(); }
  finally {
    notificationBatchDepth -= 1;
    if (notificationBatchDepth === 0) {
      const errors: unknown[] = [];
      while (deferredNotifications.size) {
        const work = [...deferredNotifications];
        deferredNotifications.clear();
        for (const run of work) { try { run(); } catch (error) { errors.push(error); } }
      }
      if (errors.length) throw new AggregateError(errors, 'One or more batched signal notifications failed');
    }
  }
}

function dispatchNotification(run: () => void): void {
  if (notificationBatchDepth > 0) deferredNotifications.add(run);
  else run();
}

export interface ReadonlySignal<T> {
  readonly value: T;
  subscribe(listener: SignalListener<T>): Unsubscribe;
}

export interface Signal<T> extends ReadonlySignal<T> {
  value: T;
  /** Stops notifications and releases all listeners. */
  dispose(): void;
}

/**
 * Creates a synchronous writable signal.
 *
 * Notifications are delivered in subscription order. Re-entrant writes are
 * queued until the current notification pass finishes. Subscribers receive
 * the value for that notification as an argument; reading `.value` always
 * returns the latest value. Subscriber errors are collected and rethrown as
 * an AggregateError after the queue has been drained.
 */
export function velo<T>(initial: T): Signal<T> {
  let current = initial;
  let disposed = false;
  let notifying = false;
  const listeners = new Set<SignalListener<T>>();
  const queue: T[] = [];

  const assertActive = (): void => {
    if (disposed) throw new Error('Signal has been disposed');
  };

  const setValue = (next: T): void => {
    assertActive();
    if (Object.is(current, next)) return;

    current = next;
    queue.push(next);
    if (notifying) return;

    dispatchNotification(() => {
      if (notifying || disposed) return;
      notifying = true;
      const errors: unknown[] = [];
      try {
        while (queue.length > 0) {
          const emitted = queue.shift() as T;
          for (const listener of [...listeners]) {
            if (!listeners.has(listener)) continue;
            try { listener(emitted); } catch (error) { errors.push(error); }
          }
        }
      } finally { notifying = false; }
      if (errors.length > 0) throw new AggregateError(errors, 'One or more signal listeners failed');
    });
  };

  return {
    get value(): T {
      return current;
    },
    set value(next: T) {
      setValue(next);
    },
    subscribe(listener: SignalListener<T>): Unsubscribe {
      assertActive();
      if (typeof listener !== 'function') {
        throw new TypeError('Signal listener must be a function');
      }
      listeners.add(listener);
      let active = true;
      return () => {
        if (!active) return;
        active = false;
        listeners.delete(listener);
      };
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      queue.length = 0;
    }
  };
}

/** Discoverable alias for `velo`; both names have identical semantics. */
export const signal = velo;
