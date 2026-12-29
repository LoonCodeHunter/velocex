import { clamp } from '../core/math.js';
export type EasingFunction = (progress: number) => number;
function checkedEasing(easing: EasingFunction): EasingFunction {
  return progress => {
    if (!Number.isFinite(progress)) throw new RangeError('easing progress must be finite');
    const value = easing(progress);
    if (!Number.isFinite(value)) throw new RangeError('easing result must be finite');
    return value;
  };
}
export const ease = Object.freeze({
  linear: checkedEasing((t: number) => t),
  easeIn: checkedEasing((t: number) => t * t),
  easeOut: checkedEasing((t: number) => 1 - (1 - t) * (1 - t)),
  easeInOut: checkedEasing((t: number) => t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2),
  cubicIn: checkedEasing((t: number) => t ** 3),
  cubicOut: checkedEasing((t: number) => 1 - (1 - t) ** 3),
  cubicInOut: checkedEasing((t: number) => t < 0.5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2),
  backOut: checkedEasing((t: number) => { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; }),
  elasticOut: checkedEasing((t: number) => t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  bounceOut: checkedEasing((t: number) => { const n1 = 7.5625; const d1 = 2.75; if (t < 1 / d1) return n1 * t * t; if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75; if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375; return n1 * (t -= 2.625 / d1) * t + 0.984375; })
});
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction {
  if (![x1, y1, x2, y2].every(Number.isFinite) || x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) throw new RangeError('Bezier x control points must be within [0, 1] and all points finite');
  return checkedEasing(progress => {
    const x = clamp(progress, 0, 1); let t = x;
    for (let i = 0; i < 8; i += 1) { const current = bezier(t, x1, x2) - x; const derivative = bezierDerivative(t, x1, x2); if (Math.abs(current) < 1e-7 || Math.abs(derivative) < 1e-7) break; t = clamp(t - current / derivative, 0, 1); }
    return bezier(t, y1, y2);
  });
}
function bezier(t: number, a: number, b: number): number { const u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t ** 3; }
function bezierDerivative(t: number, a: number, b: number): number { const u = 1 - t; return 3 * u * u * a + 6 * u * t * (b - a) + 3 * t * t * (1 - b); }
export function resolveEasing(value: string | EasingFunction): EasingFunction { if (typeof value === 'function') return checkedEasing(value); const map: Record<string, EasingFunction> = { linear: ease.linear, ease: ease.easeInOut, 'ease-in': ease.easeIn, 'ease-out': ease.easeOut, 'ease-in-out': ease.easeInOut, 'cubic-in': ease.cubicIn, 'cubic-out': ease.cubicOut, 'cubic-in-out': ease.cubicInOut, 'back-out': ease.backOut, 'elastic-out': ease.elasticOut, 'bounce-out': ease.bounceOut }; const found = map[value]; if (!found) throw new RangeError(`Unknown easing: ${value}`); return found; }
