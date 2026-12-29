import type { MotionKeyframe } from './keyframes.js';

export type MotionValue = number | string;
export type MotionState = Readonly<Record<string, MotionValue>>;
export type MotionEasing = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | (string & {});
export type ReducedMotionPolicy = 'respect' | 'always' | 'never';
export interface MotionConfig {
  readonly driver?: string;
  readonly engine?: string;
  readonly duration?: number;
  readonly delay?: number;
  readonly easing?: MotionEasing;
  readonly reducedMotion?: ReducedMotionPolicy;
  readonly respectReducedMotion?: boolean;
  readonly adaptive?: boolean;
}
export interface ResolvedMotionConfig {
  readonly driver: string;
  readonly duration: number;
  readonly delay: number;
  readonly easing: MotionEasing;
  readonly reducedMotion: ReducedMotionPolicy;
  readonly adaptive: boolean;
}
export type MotionTarget = object | string;
export interface MotionHandle {
  readonly finished: Promise<void>;
  play(): void;
  pause(): void;
  cancel(): void;
  finish(): void;
  reverse?(): void;
  seek?(progress: number): void;
  readonly currentTime?: number | null;
}
export interface MotionDriver {
  readonly name: string;
  animate(target: MotionTarget, state: MotionState, config: ResolvedMotionConfig): MotionHandle;
  animateKeyframes?(target: MotionTarget, frames: readonly MotionKeyframe[], config: ResolvedMotionConfig): MotionHandle;
  dispose?(): void;
}
