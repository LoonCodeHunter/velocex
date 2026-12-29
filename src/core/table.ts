import type { Unsubscribe } from './signal.js';

export type TableRow = object;
export type TableListener<T extends TableRow> = (rows: readonly Readonly<T>[]) => void;

export interface ReactiveTable<T extends TableRow> {
  readonly rows: readonly Readonly<T>[];
  insert(row: T): void;
  filter(predicate: (row: Readonly<T>, index: number) => boolean): readonly Readonly<T>[];
  subscribe(listener: TableListener<T>): Unsubscribe;
  dispose(): void;
}

function cloneRow<T extends TableRow>(row: T): T {
  if (row === null || typeof row !== 'object' || Array.isArray(row)) {
    throw new TypeError('Table rows must be plain object records');
  }
  const prototype = Object.getPrototypeOf(row) as object | null;
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError('Table rows must be plain object records');
  }
  return { ...row } as T;
}

function snapshot<T extends TableRow>(rows: readonly T[]): readonly Readonly<T>[] {
  return Object.freeze(rows.map(row => Object.freeze(cloneRow(row))));
}

/** Small reactive row collection with shallow, defensive snapshots. */
export function table<T extends TableRow = Record<string, unknown>>(initialRows: readonly T[] = []): ReactiveTable<T> {
  if (!Array.isArray(initialRows)) throw new TypeError('Initial table rows must be an array');
  let data = initialRows.map(cloneRow);
  let disposed = false;
  let emitting = false;
  const notificationQueue: (readonly Readonly<T>[])[] = [];
  const listeners = new Set<TableListener<T>>();

  const assertActive = (): void => {
    if (disposed) throw new Error('Table has been disposed');
  };

  const emit = (): void => {
    notificationQueue.push(snapshot(data));
    if (emitting) return;
    emitting = true;
    const errors: unknown[] = [];
    try {
      while (notificationQueue.length > 0) {
        const current = notificationQueue.shift() as readonly Readonly<T>[];
        for (const listener of [...listeners]) {
          if (!listeners.has(listener)) continue;
          try {
            listener(current);
          } catch (error) {
            errors.push(error);
          }
        }
      }
    } finally {
      emitting = false;
    }
    if (errors.length > 0) {
      throw new AggregateError(errors, 'One or more table listeners failed');
    }
  };

  return {
    get rows(): readonly Readonly<T>[] {
      return snapshot(data);
    },
    insert(row: T): void {
      assertActive();
      data.push(cloneRow(row));
      emit();
    },
    filter(predicate): readonly Readonly<T>[] {
      if (typeof predicate !== 'function') throw new TypeError('Table filter must be a function');
      return snapshot(data.filter((row, index) => predicate(Object.freeze(cloneRow(row)), index)));
    },
    subscribe(listener): Unsubscribe {
      assertActive();
      if (typeof listener !== 'function') throw new TypeError('Table listener must be a function');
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
      notificationQueue.length = 0;
    }
  };
}
