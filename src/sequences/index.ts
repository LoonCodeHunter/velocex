export { MotionSequence, sequence, wait, delay, parallel, serial, callbackStep, conditionalStep } from '../motion/sequence.js';
export type { SequenceTask, SequenceAnimationRunner } from '../motion/sequence.js';
export type { MotionSequence as Sequence } from '../motion/sequence.js';
export function chain<T>(...steps: readonly (() => T | Promise<T>)[]): Promise<T[]> { return steps.reduce<Promise<T[]>>(async (previous, step) => { const values = await previous; values.push(await step()); return values; }, Promise.resolve([])); }
export function repeatTask(task: () => void | Promise<void>, count: number): () => Promise<void> { if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('count must be non-negative'); return async () => { for (let i = 0; i < count; i += 1) await task(); }; }
export const repeat = repeatTask;
export const loop = repeatTask;
