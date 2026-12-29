import { vectorFrom, type NDVector } from './vector.js';
export function rotate(vector: NDVector, radians: number): NDVector { if (vector.dimensions !== 2 || !Number.isFinite(radians)) throw new RangeError('rotate requires a 2D vector and finite angle'); const [x, y] = vector.toArray(); const c = Math.cos(radians); const s = Math.sin(radians); return vectorFrom([x! * c - y! * s, x! * s + y! * c]); }
export function translate(vector: NDVector, offset: NDVector): NDVector { return vector.add(offset); }
export function scale(vector: NDVector, factor: number | NDVector): NDVector { return vector.multiply(factor); }
