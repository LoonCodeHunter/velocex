import { keyframes, type MotionKeyframe } from './keyframes.js';
import type { MotionConfig, MotionHandle, MotionState, MotionTarget } from './types.js';
export interface TimelineRunner {
  animate(target: MotionTarget, state: MotionState, config?: MotionConfig): MotionHandle;
  animateKeyframes?(target: MotionTarget, frames: readonly MotionKeyframe[], config?: MotionConfig): MotionHandle;
}
type TimelineItem =
  | { readonly kind: 'state'; readonly at: number; readonly target: MotionTarget; readonly state: MotionState; readonly config: MotionConfig }
  | { readonly kind: 'keyframes'; readonly at: number; readonly target: MotionTarget; readonly frames: readonly MotionKeyframe[]; readonly config: MotionConfig };
function abortReason(signal: AbortSignal): Error { const error = signal.reason instanceof Error ? signal.reason : new Error('Timeline cancelled'); if (error.name === 'Error') error.name = 'AbortError'; return error; }
/** Coordinates start offsets and cancellation across independently owned animation handles. */
export class MotionTimeline {
  #items: TimelineItem[] = [];
  #cursor = 0;
  #duration = 0;
  #speed = 1;
  #controller?: AbortController;
  #active = new Set<MotionHandle>();
  #paused = false;
  #pausedAt?: number;
  #pausedDuration = 0;
  #resume: Array<() => void> = [];
  #run?: Promise<void>;
  constructor(private readonly runner: TimelineRunner) {}
  get duration(): number { return this.#duration; }
  get isPlaying(): boolean { return Boolean(this.#controller); }
  get isPaused(): boolean { return this.#paused; }
  add(target: MotionTarget, state: MotionState, options: MotionConfig & { readonly at?: number } = {}): this {
    this.#assertEditable(); const at = options.at ?? this.#cursor;
    if (!Number.isFinite(at) || at < 0) throw new RangeError('timeline position must be non-negative');
    const { at: _at, ...config } = options;
    const safeState = Object.freeze({ ...state });
    return this.#add(Object.freeze({ kind: 'state', at, target, state: safeState, config: Object.freeze({ ...config }) }));
  }
  animate(target: MotionTarget, state: MotionState, options: MotionConfig & { readonly at?: number } = {}): this { return this.add(target, state, options); }
  addKeyframes(target: MotionTarget, inputFrames: readonly MotionKeyframe[], options: MotionConfig & { readonly at?: number } = {}): this {
    this.#assertEditable();
    const safeFrames = keyframes(...inputFrames);
    const at = options.at ?? this.#cursor;
    if (!Number.isFinite(at) || at < 0) throw new RangeError('timeline position must be non-negative');
    const { at: _at, ...config } = options;
    return this.#add(Object.freeze({ kind: 'keyframes', at, target, frames: safeFrames, config: Object.freeze({ ...config }) }));
  }
  animateKeyframes(target: MotionTarget, inputFrames: readonly MotionKeyframe[], options: MotionConfig & { readonly at?: number } = {}): this {
    return this.addKeyframes(target, inputFrames, options);
  }
  wait(duration: number): this { this.#assertEditable(); if (!Number.isFinite(duration) || duration < 0) throw new RangeError('timeline wait must be non-negative'); this.#cursor += duration; this.#duration = Math.max(this.#duration, this.#cursor); return this; }
  stagger(items: readonly { readonly target: MotionTarget; readonly state: MotionState; readonly config?: MotionConfig }[], interval: number): this { if (!Number.isFinite(interval) || interval < 0) throw new RangeError('stagger interval must be non-negative'); const base = this.#cursor; items.forEach((item, index) => this.add(item.target, item.state, { ...item.config, at: base + index * interval })); return this; }
  speed(multiplier: number): this { if (!Number.isFinite(multiplier) || multiplier <= 0 || multiplier > 100) throw new RangeError('timeline speed must be in (0, 100]'); this.#speed = multiplier; return this; }
  sort(): this { this.#assertEditable(); this.#items.sort((a, b) => a.at - b.at); return this; }
  pause(): void { if (!this.#controller || this.#paused) return; this.#paused = true; this.#pausedAt = now(); for (const handle of this.#active) handle.pause(); }
  resume(): void {
    if (!this.#paused) return;
    this.#pausedDuration += now() - this.#pausedAt!;
    this.#pausedAt = undefined;
    this.#paused = false;
    for (const handle of this.#active) handle.play();
    this.#wakeWaiters();
  }
  cancel(reason?: unknown): void {
    if (!this.#controller) return;
    this.#controller.abort(reason ?? new DOMException('Timeline cancelled', 'AbortError'));
    for (const handle of this.#active) handle.cancel();
    if (this.#paused) {
      this.#pausedDuration += now() - this.#pausedAt!;
      this.#pausedAt = undefined;
      this.#paused = false;
      this.#wakeWaiters();
    }
  }
  async restart(): Promise<void> { const previous = this.#run; this.cancel('Timeline restarted'); if (previous) await previous.catch(() => undefined); return this.play(); }
  finish(): void { for (const handle of this.#active) handle.finish(); }
  reverse(): void { this.#assertEditable(); this.#items.reverse(); this.#cursor = 0; this.#duration = this.#items.reduce((max, item) => Math.max(max, item.at + (item.config.duration ?? 300) + (item.config.delay ?? 0)), 0); }
  clear(): void { this.#assertEditable(); this.#items = []; this.#cursor = 0; this.#duration = 0; }
  async play(): Promise<void> {
    if (this.#controller) throw new Error('Timeline is already playing');
    const controller = new AbortController(); this.#controller = controller; const start = now(); this.#pausedDuration = 0; this.#pausedAt = undefined; const items = [...this.#items];
    const run = async () => {
      try {
        await Promise.all(items.map(async item => {
          await this.#waitUntil(item.at / this.#speed, start, controller.signal);
          if (controller.signal.aborted) throw abortReason(controller.signal);
          const config = { ...item.config, duration: (item.config.duration ?? 300) / this.#speed, delay: (item.config.delay ?? 0) / this.#speed };
          const handle = item.kind === 'state'
            ? this.runner.animate(item.target, item.state, config)
            : this.#animateKeyframes(item.target, item.frames, config);
          this.#active.add(handle);
          const onAbort = () => handle.cancel(); controller.signal.addEventListener('abort', onAbort, { once: true });
          try { await handle.finished; } finally { controller.signal.removeEventListener('abort', onAbort); this.#active.delete(handle); }
        }));
        if (controller.signal.aborted) throw abortReason(controller.signal);
      } finally { if (this.#controller === controller) this.#controller = undefined; this.#paused = false; this.#pausedAt = undefined; this.#pausedDuration = 0; this.#wakeWaiters(); this.#active.clear(); }
    };
    this.#run = run(); return this.#run;
  }
  dispose(): void { this.cancel('Timeline disposed'); this.#items = []; this.#cursor = 0; this.#duration = 0; }
  #assertEditable(): void { if (this.#controller) throw new Error('Cannot modify a timeline while it is playing'); }
  #add(item: TimelineItem): this {
    this.#items.push(item);
    const itemEnd = item.at + (item.config.delay ?? 0) + (item.config.duration ?? 300);
    this.#duration = Math.max(this.#duration, itemEnd);
    this.#cursor = Math.max(this.#cursor, itemEnd);
    return this;
  }
  #animateKeyframes(target: MotionTarget, frames: readonly MotionKeyframe[], config: MotionConfig): MotionHandle {
    if (!this.runner.animateKeyframes) throw new Error('Timeline runner does not support keyframe animations');
    return this.runner.animateKeyframes(target, frames, config);
  }
  #wakeWaiters(): void { this.#resume.splice(0).forEach(resolve => resolve()); }
  async #waitUntil(offset: number, start: number, signal: AbortSignal): Promise<void> {
    while (true) {
      if (signal.aborted) throw abortReason(signal);
      if (this.#paused) { await new Promise<void>((resolve, reject) => { const onAbort = () => { signal.removeEventListener('abort', onAbort); reject(abortReason(signal)); }; this.#resume.push(() => { signal.removeEventListener('abort', onAbort); resolve(); }); signal.addEventListener('abort', onAbort, { once: true }); }); continue; }
      const pausedNow = this.#paused ? now() - this.#pausedAt! : 0;
      const elapsed = now() - start - this.#pausedDuration - pausedNow;
      const remaining = offset - elapsed; if (remaining <= 0) return;
      await new Promise<void>((resolve, reject) => { const timer = setTimeout(done, Math.min(remaining, 50)); const onAbort = () => { clearTimeout(timer); signal.removeEventListener('abort', onAbort); reject(abortReason(signal)); }; function done() { signal.removeEventListener('abort', onAbort); resolve(); } signal.addEventListener('abort', onAbort, { once: true }); });
    }
  }
}
function now(): number { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }
