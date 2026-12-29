import { vectorFrom, type NDVector } from '../nd/vector.js';
import { differentiate } from '../nd/integrate.js';
export function velocity(displacement: NDVector, elapsedSeconds: number): NDVector { if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) throw new RangeError('elapsedSeconds must be greater than zero'); return displacement.scale(1 / elapsedSeconds); }
export function acceleration(changeInVelocity: NDVector, elapsedSeconds: number): NDVector { if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) throw new RangeError('elapsedSeconds must be greater than zero'); return changeInVelocity.scale(1 / elapsedSeconds); }
export function position(initial: NDVector, velocityValue: NDVector, elapsedSeconds: number): NDVector { if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) throw new RangeError('elapsedSeconds must be non-negative'); return initial.add(velocityValue.scale(elapsedSeconds)); }
export function displacement(from: NDVector, to: NDVector): NDVector { return to.subtract(from); }
export function estimateVelocity(previous: NDVector, current: NDVector, dt: number): NDVector { return differentiate(previous, current, dt); }
export function scalarVelocity(distanceValue: number, elapsedSeconds: number): number { if (![distanceValue, elapsedSeconds].every(Number.isFinite) || elapsedSeconds <= 0) throw new RangeError('elapsedSeconds must be greater than zero'); return distanceValue / elapsedSeconds; }
export function scalarAcceleration(change: number, elapsedSeconds: number): number { if (![change, elapsedSeconds].every(Number.isFinite) || elapsedSeconds <= 0) throw new RangeError('elapsedSeconds must be greater than zero'); return change / elapsedSeconds; }
export function vectorFromKinematics(values: readonly number[]): NDVector { return vectorFrom(values); }
