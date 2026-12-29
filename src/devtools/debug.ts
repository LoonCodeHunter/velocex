import { inspect as inspectValue } from './inspector.js';
import { createProfiler } from '../performance/measurement.js';
let enabled = false;
const profiler = createProfiler();
export function enableDebug(next = true): () => void { const previous = enabled; enabled = Boolean(next); return () => { enabled = previous; }; }
export function isDebugEnabled(): boolean { return enabled; }
export function inspect(target: unknown) { const report = inspectValue(target); if (enabled) console.debug('[Velocex] inspection', report); return report; }
export interface ProfileToken { readonly name: string; readonly startedAt: number; end(): number; }
export function profile(name: string): ProfileToken { if (!name.trim()) throw new TypeError('profile name must not be empty'); const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now(); let ended = false; return Object.freeze({ name, startedAt, end() { if (ended) throw new Error('profile token already ended'); ended = true; const end = typeof performance !== 'undefined' ? performance.now() : Date.now(); const duration = end - startedAt; profiler.record(name, duration); if (enabled) console.debug(`[Velocex] ${name}: ${duration.toFixed(2)}ms`); return duration; } }); }
export function profileReport() { return profiler.report(); }
