function finite(value: number, label: string): void {
  if (!Number.isFinite(value)) throw new RangeError(`${label} must be a finite number`);
}

export function clamp(value: number, minimum: number, maximum: number): number {
  finite(value, 'value'); finite(minimum, 'minimum'); finite(maximum, 'maximum');
  if (minimum > maximum) throw new RangeError('minimum must be less than or equal to maximum');
  return Math.max(minimum, Math.min(maximum, value));
}
export function lerp(start: number, end: number, progress: number): number {
  finite(start, 'start'); finite(end, 'end'); finite(progress, 'progress');
  return start + (end - start) * progress;
}
export function inverseLerp(start: number, end: number, value: number): number {
  finite(start, 'start'); finite(end, 'end'); finite(value, 'value');
  if (start === end) return 0;
  return (value - start) / (end - start);
}
export function normalize(value: number, minimum: number, maximum: number): number {
  return clamp(inverseLerp(minimum, maximum, value), 0, 1);
}
export function remap(value: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  return lerp(outMin, outMax, inverseLerp(inMin, inMax, value));
}
export function interpolate(stops: readonly number[], progress: number): number {
  if (!Array.isArray(stops) || stops.length < 2) throw new RangeError('interpolate requires at least two numeric stops');
  finite(progress, 'progress');
  for (const stop of stops) finite(stop, 'stop');
  const scaled = clamp(progress, 0, 1) * (stops.length - 1);
  const index = Math.min(Math.floor(scaled), stops.length - 2);
  return lerp(stops[index]!, stops[index + 1]!, scaled - index);
}
export function min(values: readonly number[]): number {
  if (values.length === 0) throw new RangeError('min requires at least one value');
  return Math.min(...values.map((value, i) => { finite(value, `values[${i}]`); return value; }));
}
export function max(values: readonly number[]): number {
  if (values.length === 0) throw new RangeError('max requires at least one value');
  return Math.max(...values.map((value, i) => { finite(value, `values[${i}]`); return value; }));
}
export function sum(values: readonly number[]): number {
  return values.reduce((total, value, i) => { finite(value, `values[${i}]`); return total + value; }, 0);
}
export function average(values: readonly number[]): number {
  if (values.length === 0) throw new RangeError('average requires at least one value');
  return sum(values) / values.length;
}
export function median(values: readonly number[]): number {
  if (values.length === 0) throw new RangeError('median requires at least one value');
  const sorted = values.map((value, i) => { finite(value, `values[${i}]`); return value; }).sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}
export function variance(values: readonly number[]): number {
  if (values.length === 0) throw new RangeError('variance requires at least one value');
  const mean = average(values);
  return average(values.map(value => (value - mean) ** 2));
}
export function standardDeviation(values: readonly number[]): number { return Math.sqrt(variance(values)); }
export function radians(degrees: number): number { finite(degrees, 'degrees'); return degrees * Math.PI / 180; }
export function degrees(radiansValue: number): number { finite(radiansValue, 'radians'); return radiansValue * 180 / Math.PI; }
export function roundTo(value: number, precision = 0): number {
  finite(value, 'value');
  if (!Number.isSafeInteger(precision) || Math.abs(precision) > 12) throw new RangeError('precision must be an integer between -12 and 12');
  const factor = 10 ** precision;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
export function smoothstep(edge0: number, edge1: number, value: number): number {
  const x = normalize(value, edge0, edge1); return x * x * (3 - 2 * x);
}
export function smootherstep(edge0: number, edge1: number, value: number): number {
  const x = normalize(value, edge0, edge1); return x ** 3 * (x * (x * 6 - 15) + 10);
}
export function approximately(a: number, b: number, epsilon = 1e-6): boolean {
  finite(a, 'a'); finite(b, 'b'); finite(epsilon, 'epsilon');
  if (epsilon < 0) throw new RangeError('epsilon must be non-negative');
  return Math.abs(a - b) <= epsilon;
}
export function withinRange(value: number, minimum: number, maximum: number): boolean {
  finite(value, 'value'); finite(minimum, 'minimum'); finite(maximum, 'maximum');
  if (minimum > maximum) throw new RangeError('minimum must not exceed maximum');
  return value >= minimum && value <= maximum;
}
export function distance(a: number, b: number): number { finite(a, 'a'); finite(b, 'b'); return Math.abs(a - b); }
export function magnitude(values: readonly number[]): number {
  let result = 0; for (let i = 0; i < values.length; i += 1) { finite(values[i]!, `values[${i}]`); result = Math.hypot(result, values[i]!); } return result;
}
export function ifElse<T>(condition: boolean | (() => boolean), whenTrue: () => T, whenFalse: () => T): T {
  if (typeof whenTrue !== 'function' || typeof whenFalse !== 'function') throw new TypeError('ifElse branches must be functions');
  const result = typeof condition === 'function' ? condition() : condition;
  if (typeof result !== 'boolean') throw new TypeError('ifElse condition must return a boolean');
  return result ? whenTrue() : whenFalse();
}
