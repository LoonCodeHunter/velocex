import type { MotionDriver, MotionHandle, MotionState, MotionTarget, ResolvedMotionConfig } from '../motion/types.js';
import type { MotionKeyframe } from '../motion/keyframes.js';

export interface ExternalAnimateResult {
  readonly finished?: Promise<unknown>;
  stop?(): void;
  cancel?(): void;
  pause?(): void;
  play?(): void;
  finish?(): void;
}

export type ExternalAnimate = (
  target: MotionTarget,
  state: MotionState,
  options: Readonly<Record<string, unknown>>
) => ExternalAnimateResult | Promise<ExternalAnimateResult>;
export type ExternalAnimateKeyframes = (
  target: MotionTarget,
  frames: readonly MotionKeyframe[],
  options: Readonly<Record<string, unknown>>
) => ExternalAnimateResult | Promise<ExternalAnimateResult>;

/**
 * Adapts an external animation capability to Velocex's driver contract.
 * Velocex controls lifecycle coordination; the external engine still performs
 * the animation and owns its rendering implementation.
 */
export function createMotionDriver(name: string, animate: ExternalAnimate, animateKeyframes?: ExternalAnimateKeyframes): MotionDriver {
  if (!name.trim() || typeof animate !== 'function') {
    throw new TypeError('driver requires a name and animate function');
  }

  const driver: MotionDriver = {
    name,
    animate(target, state, config: ResolvedMotionConfig): MotionHandle {
      const options = {
        duration: config.duration,
        delay: config.delay,
        easing: config.easing,
        reducedMotion: config.reducedMotion
      };
      return createExternalHandle(() => animate(target, state, options));
    }
  };
  if (animateKeyframes) {
    driver.animateKeyframes = (target, frames, config) => {
      const options = {
        duration: config.duration,
        delay: config.delay,
        easing: config.easing,
        reducedMotion: config.reducedMotion
      };
      return createExternalHandle(() => animateKeyframes(target, frames, options));
    };
  }
  return driver;
}

function createExternalHandle(start: () => ExternalAnimateResult | Promise<ExternalAnimateResult>): MotionHandle {
  let external: ExternalAnimateResult | undefined;
  let cancelled = false;
  let settled = false;
  let requestedAction: 'play' | 'pause' | 'finish' | null = null;
  let resolveFinished!: () => void;
  let rejectFinished!: (reason?: unknown) => void;

  const finished = new Promise<void>((resolve, reject) => {
    resolveFinished = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    rejectFinished = reason => {
      if (settled) return;
      settled = true;
      reject(reason);
    };
  });

  void Promise.resolve()
    .then(start)
    .then(result => {
      external = result;
      if (cancelled) {
        (result.cancel ?? result.stop)?.call(result);
        rejectFinished(abortError());
        return;
      }
      if (requestedAction === 'play') result.play?.();
      if (requestedAction === 'pause') result.pause?.();
      if (requestedAction === 'finish') {
        result.finish?.();
        if (!result.finished) resolveFinished();
      }
      if (result.finished) {
        void result.finished.then(() => resolveFinished(), rejectFinished);
      } else if (requestedAction !== 'finish') {
        resolveFinished();
      }
    }, rejectFinished);

  return Object.freeze({
    finished,
    play() {
      requestedAction = 'play';
      external?.play?.();
    },
    pause() {
      requestedAction = 'pause';
      external?.pause?.();
    },
    cancel() {
      if (cancelled || settled) return;
      cancelled = true;
      (external?.cancel ?? external?.stop)?.call(external);
      rejectFinished(abortError());
    },
    finish() {
      requestedAction = 'finish';
      external?.finish?.();
      if (external && !external.finished) resolveFinished();
    }
  });
}

function abortError(): Error {
  if (typeof DOMException !== 'undefined') return new DOMException('Animation cancelled', 'AbortError');
  const error = new Error('Animation cancelled');
  error.name = 'AbortError';
  return error;
}

export function MotionDriverAdapter(animate: ExternalAnimate, name = 'external-motion'): MotionDriver {
  return createMotionDriver(name, animate);
}

export function bindMotion(driver: MotionDriver): MotionDriver {
  if (!driver || typeof driver.animate !== 'function') throw new TypeError('driver must implement animate');
  return driver;
}

export function bindAnimate(animate: ExternalAnimate, name?: string): MotionDriver {
  return createMotionDriver(name ?? 'external-animation', animate);
}

export const MotionComponentAdapter = (component: unknown) => Object.freeze({ kind: 'motion-component', component });
export const MotionValueAdapter = (value: unknown) => Object.freeze({ kind: 'motion-value', value });
export const MotionTimelineAdapter = (timeline: unknown) => Object.freeze({ kind: 'motion-timeline', timeline });
