import type { MotionState, MotionTarget } from './types.js';
import type { Variation, VariationMap } from './variation.js';
export type SequenceTask = (signal: AbortSignal) => void | Promise<void>;
export type SequenceAnimationRunner = (target: MotionTarget, state: MotionState, signal: AbortSignal) => void | Promise<void>;
type Step =
  | { readonly type: 'task'; readonly run: SequenceTask }
  | { readonly type: 'wait'; readonly duration: number }
  | { readonly type: 'parallel'; readonly tasks: readonly SequenceTask[] }
  | { readonly type: 'conditional'; readonly condition: () => boolean; readonly run: SequenceTask };
const MAX_TIMER_MS = 2_147_483_647;
function abortError(reason: unknown): Error { if (reason instanceof Error) return reason; const error = new Error(typeof reason === 'string' ? reason : 'The sequence was cancelled'); error.name = 'AbortError'; return error; }
function throwIfAborted(signal: AbortSignal): void { if (signal.aborted) throw abortError(signal.reason); }
function makeAbortController(parent?: AbortSignal): { controller: AbortController; dispose: () => void } { const controller = new AbortController(); if (!parent) return { controller, dispose() {} }; const relay = () => controller.abort(parent.reason); parent.addEventListener('abort', relay, { once: true }); if (parent.aborted) relay(); return { controller, dispose: () => parent.removeEventListener('abort', relay) }; }

/** A reusable orchestration plan. It owns ordering and cancellation, not a renderer. */
export class MotionSequence {
  #steps: Step[] = [];
  #controller?: AbortController;
  #activePromise?: Promise<void>;
  #paused = false;
  #resumeWaiters: Array<() => void> = [];
  #speed = 1;
  #startIndex = 0;
  #status: 'idle' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed' = 'idle';
  constructor(private readonly runner?: SequenceAnimationRunner) {}
  get isPlaying(): boolean { return this.#status === 'running' || this.#status === 'paused'; }
  get isPaused(): boolean { return this.#paused; }
  get status(): string { return this.#status; }
  get length(): number { return this.#steps.length; }
  #assertEditable(): void { if (this.isPlaying) throw new Error('Cannot modify a sequence while it is playing'); }
  task(run: SequenceTask): this { this.#assertEditable(); if (typeof run !== 'function') throw new TypeError('Sequence task must be a function'); this.#steps.push({ type: 'task', run }); return this; }
  animate(run: SequenceTask): this;
  animate(target: MotionTarget, state: MotionState): this;
  animate(targetOrRun: MotionTarget | SequenceTask, state?: MotionState): this {
    if (typeof targetOrRun === 'function' && state === undefined) return this.task(targetOrRun as SequenceTask);
    if (!this.runner || !state) throw new Error('This sequence has no animation runner. Create it with MotionAdapter().sequence().');
    const target = targetOrRun as MotionTarget;
    return this.task(signal => this.runner!(target, state, signal));
  }
  variation<T extends VariationMap>(target: MotionTarget, states: Variation<T>, name: keyof T): this { return this.animate(target, states.get(name)); }
  wait(duration: number): this { this.#assertEditable(); if (!Number.isFinite(duration) || duration < 0 || duration > MAX_TIMER_MS) throw new RangeError(`Wait duration must be between 0 and ${MAX_TIMER_MS} milliseconds`); this.#steps.push({ type: 'wait', duration }); return this; }
  parallel(...tasks: SequenceTask[]): this { this.#assertEditable(); if (!tasks.length || tasks.some(task => typeof task !== 'function')) throw new TypeError('parallel() requires one or more task functions'); this.#steps.push({ type: 'parallel', tasks: Object.freeze([...tasks]) }); return this; }
  when(condition: () => boolean, run: SequenceTask): this { this.#assertEditable(); if (typeof condition !== 'function' || typeof run !== 'function') throw new TypeError('when() expects a predicate and task'); this.#steps.push({ type: 'conditional', condition, run }); return this; }
  repeat(count: number): this { this.#assertEditable(); if (!Number.isSafeInteger(count) || count < 0 || count > 10_000) throw new RangeError('repeat count must be from 0 to 10000'); const template = [...this.#steps]; for (let index = 1; index < count; index += 1) this.#steps.push(...template); if (count === 0) this.#steps = []; return this; }
  loop(count = 1): this { return this.repeat(count); }
  speed(multiplier: number): this { if (!Number.isFinite(multiplier) || multiplier <= 0 || multiplier > 100) throw new RangeError('speed must be greater than 0 and at most 100'); this.#speed = multiplier; return this; }
  seek(progress: number): this { this.#assertEditable(); if (!Number.isFinite(progress) || progress < 0 || progress > 1) throw new RangeError('progress must be in [0, 1]'); this.#startIndex = Math.min(this.#steps.length, Math.floor(progress * this.#steps.length)); return this; }
  reverse(): this { this.#assertEditable(); this.#steps.reverse(); this.#startIndex = 0; return this; }
  pause(): void { if (!this.isPlaying || this.#paused) return; this.#paused = true; this.#status = 'paused'; }
  resume(): void { if (!this.#paused) return; this.#paused = false; this.#status = 'running'; for (const resolve of this.#resumeWaiters.splice(0)) resolve(); }
  cancel(reason?: unknown): void { if (!this.#controller) return; this.#controller.abort(reason ?? abortError(undefined)); this.#status = 'cancelled'; this.resume(); }
  async restart(): Promise<void> { const previous = this.#activePromise; if (this.#controller) this.cancel('Sequence restarted'); if (previous) await previous.catch(() => undefined); this.#startIndex = 0; return this.play(); }
  play(): Promise<void> {
    if (this.#controller) return Promise.reject(new Error('Sequence is already playing'));
    const controller = new AbortController(); this.#controller = controller; this.#status = 'running'; this.#paused = false;
    const steps = [...this.#steps]; const startIndex = this.#startIndex; this.#startIndex = 0;
    const run = async (): Promise<void> => {
      try { for (let index = startIndex; index < steps.length; index += 1) { throwIfAborted(controller.signal); await this.#waitUntilResumed(controller.signal); await this.#execute(steps[index]!, controller.signal); } throwIfAborted(controller.signal); this.#status = 'completed'; }
      catch (error) { if (controller.signal.aborted) this.#status = 'cancelled'; else this.#status = 'failed'; throw error; }
      finally { if (this.#controller === controller) this.#controller = undefined; this.#paused = false; this.#resumeWaiters.splice(0).forEach(resolve => resolve()); }
    };
    this.#activePromise = run(); return this.#activePromise;
  }
  async #waitUntilResumed(signal: AbortSignal): Promise<void> { while (this.#paused) { throwIfAborted(signal); await new Promise<void>((resolve, reject) => { const onAbort = () => { signal.removeEventListener('abort', onAbort); reject(abortError(signal.reason)); }; this.#resumeWaiters.push(() => { signal.removeEventListener('abort', onAbort); resolve(); }); signal.addEventListener('abort', onAbort, { once: true }); }); } }
  async #wait(duration: number, signal: AbortSignal): Promise<void> {
    let remaining = duration / this.#speed;
    while (remaining > 0) {
      await this.#waitUntilResumed(signal); throwIfAborted(signal);
      const slice = Math.min(remaining, 50); const start = Date.now();
      await new Promise<void>((resolve, reject) => { const timer = setTimeout(done, slice); const onAbort = () => { clearTimeout(timer); signal.removeEventListener('abort', onAbort); reject(abortError(signal.reason)); }; function done() { signal.removeEventListener('abort', onAbort); resolve(); } signal.addEventListener('abort', onAbort, { once: true }); });
      remaining -= Math.min(slice, Math.max(0, Date.now() - start));
    }
  }
  async #execute(step: Step, signal: AbortSignal): Promise<void> {
    throwIfAborted(signal);
    switch (step.type) {
      case 'task': await step.run(signal); throwIfAborted(signal); return;
      case 'wait': await this.#wait(step.duration, signal); return;
      case 'conditional': if (step.condition()) { await step.run(signal); throwIfAborted(signal); } return;
      case 'parallel': {
        const child = makeAbortController(signal); let failure: unknown; let failed = false;
        const work = step.tasks.map(async task => { try { await task(child.controller.signal); } catch (error) { if (!child.controller.signal.aborted) { failed = true; failure = error; child.controller.abort(error); } throw error; } });
        const results = await Promise.allSettled(work); child.dispose(); if (failed) throw failure; const rejected = results.find(result => result.status === 'rejected'); if (rejected?.status === 'rejected') throw rejected.reason; throwIfAborted(signal); return;
      }
    }
  }
}
export function sequence(runner?: SequenceAnimationRunner): MotionSequence { return new MotionSequence(runner); }
export function wait(duration: number): SequenceTask { if (!Number.isFinite(duration) || duration < 0) throw new RangeError('duration must be non-negative'); return signal => new Promise((resolve, reject) => { if (signal.aborted) { reject(abortError(signal.reason)); return; } const timer = setTimeout(resolve, duration); signal.addEventListener('abort', () => { clearTimeout(timer); reject(abortError(signal.reason)); }, { once: true }); }); }
export function parallel(...tasks: SequenceTask[]): SequenceTask { if (!tasks.length) throw new RangeError('parallel requires at least one task'); return async signal => { const child = makeAbortController(signal); try { await Promise.all(tasks.map(task => task(child.controller.signal))); } catch (error) { child.controller.abort(error); throw error; } finally { child.dispose(); } }; }
export function serial(...tasks: SequenceTask[]): SequenceTask { return async signal => { for (const task of tasks) { throwIfAborted(signal); await task(signal); } }; }
export const delay = wait;
export function callbackStep(callback: () => void): SequenceTask { return () => { callback(); }; }
export function conditionalStep(predicate: () => boolean, task: SequenceTask): SequenceTask { return signal => predicate() ? task(signal) : undefined; }
