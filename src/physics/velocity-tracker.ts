export interface VelocityTrackerOptions { readonly smoothing?: number; readonly maxSamples?: number; }
export interface VelocitySample { readonly value: number; readonly acceleration: number; readonly timestamp: number; }
export interface VelocityTracker { readonly value: number; readonly acceleration: number; readonly samples: readonly VelocitySample[]; update(position: number, deltaMs: number): number; reset(position?: number): void; }
export function velocityTracker(options: VelocityTrackerOptions = {}): VelocityTracker {
  const smoothing = options.smoothing ?? 0.2; const maxSamples = options.maxSamples ?? 32;
  if (!Number.isFinite(smoothing) || smoothing <= 0 || smoothing > 1 || !Number.isSafeInteger(maxSamples) || maxSamples < 2 || maxSamples > 4096) throw new RangeError('invalid velocity tracker options');
  let previous: number | undefined; let currentVelocity = 0; let currentAcceleration = 0; let lastVelocity = 0; let timestamp = 0; const history: VelocitySample[] = [];
  return { get value() { return currentVelocity; }, get acceleration() { return currentAcceleration; }, get samples() { return Object.freeze([...history]); }, update(position, deltaMs) { if (![position, deltaMs].every(Number.isFinite) || deltaMs <= 0) throw new RangeError('position must be finite and deltaMs greater than zero'); lastVelocity = currentVelocity; const instantaneous = previous === undefined ? 0 : (position - previous) / deltaMs * 1000; currentVelocity += (instantaneous - currentVelocity) * smoothing; currentAcceleration = (currentVelocity - lastVelocity) / (deltaMs / 1000); previous = position; timestamp += deltaMs; history.push(Object.freeze({ value: currentVelocity, acceleration: currentAcceleration, timestamp })); if (history.length > maxSamples) history.shift(); return currentVelocity; }, reset(position) { previous = position; currentVelocity = 0; currentAcceleration = 0; lastVelocity = 0; timestamp = 0; history.length = 0; } };
}
export const velocity = velocityTracker;
