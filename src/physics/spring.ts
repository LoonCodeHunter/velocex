export interface SpringConfig { readonly stiffness?: number; readonly damping?: number; readonly mass?: number; readonly precision?: number; }
export interface SpringState { readonly position: number; readonly velocity: number; readonly target: number; readonly done: boolean; }
export interface SpringController { readonly state: SpringState; setTarget(target: number): void; step(dt: number): SpringState; reset(position?: number): void; }
const MAX_SPRING_SUBSTEPS = 10_000;
export function spring(config: SpringConfig = {}): SpringController {
  const stiffness = config.stiffness ?? 220; const dampingRatio = config.damping ?? 24; const massValue = config.mass ?? 1; const precision = config.precision ?? 0.001;
  if (![stiffness, dampingRatio, massValue, precision].every(Number.isFinite) || stiffness <= 0 || dampingRatio < 0 || massValue <= 0 || precision <= 0) throw new RangeError('spring stiffness/mass/precision must be positive and damping non-negative');
  let x = 0; let v = 0; let target = 0;
  const snapshot = (): SpringState => Object.freeze({ position: x, velocity: v, target, done: Math.abs(target - x) <= precision && Math.abs(v) <= precision });
  return {
    get state() { return snapshot(); },
    setTarget(next) { if (!Number.isFinite(next)) throw new RangeError('target must be finite'); target = next; },
    step(dt) {
      if (!Number.isFinite(dt) || dt < 0 || dt > 1) throw new RangeError('spring dt must be between 0 and 1 seconds');
      const responseRate = Math.max(Math.sqrt(stiffness / massValue), dampingRatio / massValue);
      if (!Number.isFinite(responseRate)) throw new RangeError('spring configuration exceeds the stable integration range');
      const count = Math.max(1, Math.ceil(dt * Math.max(120, responseRate / 0.2)));
      if (count > MAX_SPRING_SUBSTEPS) throw new RangeError('spring step requires too many integration substeps');
      const h = dt / count;
      // Resolve the fastest spring response finely enough for semi-implicit Euler stability.
      let nextPosition = x;
      let nextVelocity = v;
      for (let i = 0; i < count; i += 1) {
        const acceleration = (-stiffness * (nextPosition - target) - dampingRatio * nextVelocity) / massValue;
        const velocity = nextVelocity + acceleration * h;
        const position = nextPosition + velocity * h;
        if (!Number.isFinite(velocity) || !Number.isFinite(position)) throw new RangeError('spring integration produced a non-finite state');
        nextVelocity = velocity;
        nextPosition = position;
      }
      x = nextPosition;
      v = nextVelocity;
      if (Math.abs(target - x) <= precision && Math.abs(v) <= precision) { x = target; v = 0; }
      return snapshot();
    },
    reset(next = 0) { if (!Number.isFinite(next)) throw new RangeError('position must be finite'); x = next; v = 0; target = next; }
  };
}
