export interface ProfileEntry { readonly name: string; readonly calls: number; readonly totalMs: number; readonly averageMs: number; readonly maxMs: number; }
export class Profiler {
  #entries = new Map<string, { calls: number; total: number; max: number }>();
  async profile<T>(name: string, work: () => T | Promise<T>): Promise<T> { if (!name.trim()) throw new TypeError('profile name must not be empty'); const start = typeof performance !== 'undefined' ? performance.now() : Date.now(); try { return await work(); } finally { const end = typeof performance !== 'undefined' ? performance.now() : Date.now(); const duration = end - start; const current = this.#entries.get(name) ?? { calls: 0, total: 0, max: 0 }; current.calls += 1; current.total += duration; current.max = Math.max(current.max, duration); this.#entries.set(name, current); } }
  report(): readonly ProfileEntry[] { return Object.freeze([...this.#entries].map(([name, entry]) => Object.freeze({ name, calls: entry.calls, totalMs: entry.total, averageMs: entry.total / entry.calls, maxMs: entry.max })).sort((a, b) => b.totalMs - a.totalMs)); }
  clear(): void { this.#entries.clear(); }
}
