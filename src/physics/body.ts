import { vecND, type NDVector } from '../nd/vector.js';
import { integrateVelocity, integratePosition } from '../nd/integrate.js';
export interface BodyOptions { readonly position?: NDVector; readonly velocity?: NDVector; readonly acceleration?: NDVector; readonly mass?: number; readonly damping?: number; }
export interface PhysicsBody { readonly position: NDVector; readonly velocity: NDVector; readonly acceleration: NDVector; readonly mass: number; readonly sleeping: boolean; applyForce(force: NDVector): void; setTarget(target: NDVector): void; step(dt: number): void; reset(): void; }
export function createBody(options: BodyOptions = {}): PhysicsBody {
  const dimensions = options.position?.dimensions ?? options.velocity?.dimensions ?? options.acceleration?.dimensions ?? 2;
  const pos0 = options.position?.clone() ?? vecND(dimensions); const vel0 = options.velocity?.clone() ?? vecND(dimensions); const acc0 = options.acceleration?.clone() ?? vecND(dimensions);
  if ([pos0, vel0, acc0].some(value => value.dimensions !== dimensions)) throw new RangeError('body vector dimensions must match');
  const massValue = options.mass ?? 1; const drag = options.damping ?? 0;
  if (!Number.isFinite(massValue) || massValue <= 0 || !Number.isFinite(drag) || drag < 0) throw new RangeError('body mass must be positive and damping non-negative');
  let p = pos0; let v = vel0; let accumulated = acc0; let target: NDVector | undefined;
  return {
    get position() { return p.clone(); }, get velocity() { return v.clone(); }, get acceleration() { return accumulated.clone(); }, get mass() { return massValue; }, get sleeping() { return v.magnitude() < 1e-6 && accumulated.magnitude() < 1e-6; },
    applyForce(force) { if (force.dimensions !== dimensions) throw new RangeError('force dimensions must match body'); accumulated = accumulated.add(force.scale(1 / massValue)); },
    setTarget(next) { if (next.dimensions !== dimensions) throw new RangeError('target dimensions must match body'); target = next.clone(); },
    step(dt) { if (!Number.isFinite(dt) || dt < 0 || dt > 1) throw new RangeError('body dt must be between 0 and 1 seconds'); if (target) accumulated = accumulated.add(target.subtract(p).scale(12)).subtract(v.scale(5)); v = integrateVelocity(v, accumulated, dt); if (drag) v = v.scale(Math.exp(-drag * dt)); p = integratePosition(p, v, dt); accumulated = vecND(dimensions); },
    reset() { p = pos0.clone(); v = vel0.clone(); accumulated = acc0.clone(); target = undefined; }
  };
}
export interface Simulation { readonly bodies: readonly PhysicsBody[]; add(body: PhysicsBody): void; remove(body: PhysicsBody): boolean; step(dt: number): void; reset(): void; }
export function createSimulation(): Simulation { const bodies: PhysicsBody[] = []; return { get bodies() { return Object.freeze([...bodies]); }, add(body) { if (!body || typeof body.step !== 'function') throw new TypeError('body must implement step()'); if (bodies.includes(body)) throw new Error('body is already in simulation'); bodies.push(body); }, remove(body) { const index = bodies.indexOf(body); if (index < 0) return false; bodies.splice(index, 1); return true; }, step(dt) { if (!Number.isFinite(dt) || dt < 0 || dt > 1) throw new RangeError('simulation dt must be between 0 and 1 seconds'); for (const body of [...bodies]) body.step(dt); }, reset() { for (const body of bodies) body.reset(); } }; }
