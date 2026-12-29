import type { MotionState } from './types.js';
import { validateMotionState } from './validate.js';

export interface MotionKeyframe { readonly offset?: number; readonly state: MotionState; readonly easing?: string; }

export function keyframes(...frames: readonly (MotionState | MotionKeyframe)[]): readonly MotionKeyframe[] {
  if (frames.length < 2) throw new RangeError('keyframes requires at least two frames');
  const normalized = frames.map((frame, index) => {
    if (frame === null || typeof frame !== 'object' || Array.isArray(frame)) {
      throw new TypeError('keyframe must be a state object or frame descriptor');
    }
    const isFrame = Object.hasOwn(frame, 'state')
      && (typeof (frame as MotionKeyframe).state === 'object'
        || Object.hasOwn(frame, 'offset')
        || Object.hasOwn(frame, 'easing'));
    const entry = isFrame ? frame as MotionKeyframe : { state: frame as MotionState };
    const offset = entry.offset ?? index / (frames.length - 1);
    if (!Number.isFinite(offset) || offset < 0 || offset > 1) throw new RangeError('keyframe offset must be in [0, 1]');
    if (entry.easing !== undefined && (typeof entry.easing !== 'string' || !entry.easing.trim())) {
      throw new TypeError('keyframe easing must be a non-empty string');
    }
    const normalizedFrame: MotionKeyframe = {
      state: validateMotionState(entry.state),
      offset,
      ...(entry.easing === undefined ? {} : { easing: entry.easing })
    };
    return Object.freeze(normalizedFrame);
  });
  if (normalized.some((frame, index) => index > 0 && frame.offset! < normalized[index - 1]!.offset!)) throw new RangeError('keyframe offsets must be ordered');
  return Object.freeze(normalized);
}

export function frame(state: MotionState, offset?: number): MotionKeyframe {
  if (offset !== undefined && (!Number.isFinite(offset) || offset < 0 || offset > 1)) {
    throw new RangeError('keyframe offset must be in [0, 1]');
  }
  const safeState = validateMotionState(state);
  return Object.freeze(offset === undefined ? { state: safeState } : { state: safeState, offset });
}

export const frames = keyframes;
