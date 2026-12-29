import type { MotionConfig } from './types.js';
export const transitions = Object.freeze({
  instant: Object.freeze({ duration: 0, easing: 'linear' }),
  fast: Object.freeze({ duration: 140, easing: 'ease-out' }),
  standard: Object.freeze({ duration: 240, easing: 'ease-in-out' }),
  expressive: Object.freeze({ duration: 420, easing: 'cubic-out' }),
  gentle: Object.freeze({ duration: 600, easing: 'ease-in-out' })
} satisfies Record<string, MotionConfig>);
export function transition(config: MotionConfig = {}): Readonly<MotionConfig> { const duration = config.duration ?? transitions.standard.duration; const delay = config.delay ?? 0; if (![duration, delay].every(Number.isFinite) || duration < 0 || delay < 0) throw new RangeError('transition duration and delay must be non-negative'); return Object.freeze({ ...transitions.standard, ...config }); }
export function delay(duration: number): MotionConfig { if (!Number.isFinite(duration) || duration < 0) throw new RangeError('delay must be non-negative'); return Object.freeze({ duration: 0, delay: duration }); }
export function stagger(count: number, interval: number, initialDelay = 0): number[] { if (!Number.isSafeInteger(count) || count < 0 || !Number.isFinite(interval) || interval < 0 || !Number.isFinite(initialDelay) || initialDelay < 0) throw new RangeError('invalid stagger arguments'); return Array.from({ length: count }, (_, index) => initialDelay + index * interval); }
export const pacing = Object.freeze({ stagger, delay });
export const pace = pacing;
