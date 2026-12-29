export type FrameCallback = (time: number) => void;
export interface FrameScheduler { schedule(callback: FrameCallback): number; cancel(id: number): void; flush(time?: number): void; dispose(): void; readonly pending: number; }
export function createFrameScheduler(): FrameScheduler {
  let nextId = 1; const callbacks = new Map<number, FrameCallback>(); let frameId: number | ReturnType<typeof setTimeout> | undefined; let disposed = false;
  const request = (callback: FrameCallback) => typeof requestAnimationFrame === 'function' ? requestAnimationFrame(callback) : setTimeout(() => callback(Date.now()), 16) as unknown as number;
  const cancelFrame = (id: number) => typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id);
  const flush = (time = typeof performance !== 'undefined' ? performance.now() : Date.now()) => { frameId = undefined; const work = [...callbacks.entries()]; callbacks.clear(); for (const [id, callback] of work) { if (!disposed && id > 0) callback(time); } if (callbacks.size) requestFlush(); };
  const requestFlush = () => { if (frameId === undefined) frameId = request(flush); };
  return { schedule(callback) { if (disposed) throw new Error('scheduler has been disposed'); if (typeof callback !== 'function') throw new TypeError('callback must be a function'); const id = nextId++; callbacks.set(id, callback); requestFlush(); return id; }, cancel(id) { callbacks.delete(id); }, flush, dispose() { if (disposed) return; disposed = true; callbacks.clear(); if (frameId !== undefined) cancelFrame(frameId as number); frameId = undefined; }, get pending() { return callbacks.size; } };
}
