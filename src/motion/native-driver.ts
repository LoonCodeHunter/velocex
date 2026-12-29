import type { MotionKeyframe } from './keyframes.js';
import type { MotionDriver, MotionHandle, MotionState, MotionTarget, ResolvedMotionConfig } from './types.js';
interface WebAnimationsTarget { animate(keyframes: Keyframe[], options: KeyframeAnimationOptions): Animation; }
/** Uses the platform Web Animations API; this adapter does not reproduce an external motion library. */
export class NativeDriver implements MotionDriver {
  readonly name = 'native';
  animate(target: MotionTarget, state: MotionState, config: ResolvedMotionConfig): MotionHandle {
    return this.#animate(target, [state as Keyframe], config);
  }
  animateKeyframes(target: MotionTarget, frames: readonly MotionKeyframe[], config: ResolvedMotionConfig): MotionHandle {
    const nativeFrames = frames.map(({ state, offset, easing }) => ({
      ...state,
      offset,
      ...(easing === undefined ? {} : { easing })
    }));
    return this.#animate(target, nativeFrames, config);
  }
  #animate(target: MotionTarget, frames: Keyframe[], config: ResolvedMotionConfig): MotionHandle {
    const nativeTarget = target as Partial<WebAnimationsTarget>;
    if (!target || typeof nativeTarget.animate !== 'function') throw new TypeError('NativeDriver requires an object that supports the Web Animations API');
    const animation = nativeTarget.animate.call(target, frames, { duration: config.duration, delay: config.delay, easing: config.easing, fill: 'both' });
    const finished = animation.finished.then(() => undefined);
    // Cancellation intentionally preserves the platform promise rejection semantics.
    return Object.freeze({
      finished,
      play: () => animation.play(), pause: () => animation.pause(), cancel: () => animation.cancel(), finish: () => animation.finish(),
      reverse: () => animation.reverse(),
      seek: (progress: number) => { if (!Number.isFinite(progress) || progress < 0 || progress > 1) throw new RangeError('seek progress must be in [0, 1]'); const effect = animation.effect; if (effect && 'getComputedTiming' in effect) { const duration = effect.getComputedTiming().duration; if (typeof duration === 'number') animation.currentTime = duration * progress; } },
      get currentTime() { return typeof animation.currentTime === 'number' ? animation.currentTime : null; }
    });
  }
}
