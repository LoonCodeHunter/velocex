export const MAX_VECTOR_DIMENSIONS = 1_000_000;
export interface NDVector {
  readonly dimensions: number;
  readonly values: Float64Array;
  add(other: NDVector): NDVector;
  subtract(other: NDVector): NDVector;
  multiply(other: NDVector | number): NDVector;
  divide(other: NDVector | number): NDVector;
  scale(scalar: number): NDVector;
  dot(other: NDVector): number;
  magnitude(): number;
  normalise(): NDVector;
  normalize(): NDVector;
  distance(other: NDVector): number;
  clone(): NDVector;
  toArray(): number[];
  map(mapper: (value: number, index: number) => number): NDVector;
  get(index: number): number;
}
const storage = new WeakMap<DenseVector, Float64Array>();
function dataOf(vector: NDVector): Float64Array { const data = storage.get(vector as DenseVector); if (!data) throw new TypeError('Expected a Velocex vector created by vec.nd()'); return data; }
function finite(value: number, label: string): void { if (!Number.isFinite(value)) throw new RangeError(`${label} must be finite`); }
function componentAt(vector: NDVector, index: number): number { const dense = storage.get(vector as DenseVector); if (dense) return dense[index]!; const sparse = sparseStorage.get(vector as SparseVector); if (sparse) return sparse.get(index) ?? 0; throw new TypeError('Expected a Velocex vector'); }
function pair(a: NDVector, b: NDVector): [Float64Array, Float64Array] { if (a.dimensions !== b.dimensions) throw new RangeError(`Vector dimension mismatch: ${a.dimensions} !== ${b.dimensions}`); const left = storage.get(a as DenseVector) ?? Float64Array.from({ length: a.dimensions }, (_, i) => componentAt(a, i)); const right = storage.get(b as DenseVector) ?? Float64Array.from({ length: b.dimensions }, (_, i) => componentAt(b, i)); return [left, right]; }
class DenseVector implements NDVector {
  readonly dimensions: number;
  constructor(values: Float64Array) { this.dimensions = values.length; storage.set(this, values); Object.freeze(this); }
  get values(): Float64Array { return dataOf(this).slice(); }
  get(index: number): number { if (!Number.isSafeInteger(index) || index < 0 || index >= this.dimensions) throw new RangeError('Vector index out of range'); return dataOf(this)[index]!; }
  add(other: NDVector): NDVector { const [a, b] = pair(this, other); return new DenseVector(a.map((value, i) => value + b[i]!)); }
  subtract(other: NDVector): NDVector { const [a, b] = pair(this, other); return new DenseVector(a.map((value, i) => value - b[i]!)); }
  multiply(other: NDVector | number): NDVector { if (typeof other === 'number') return this.scale(other); const [a, b] = pair(this, other); return new DenseVector(a.map((value, i) => value * b[i]!)); }
  divide(other: NDVector | number): NDVector { if (typeof other === 'number') { finite(other, 'divisor'); if (other === 0) throw new RangeError('division by zero'); return this.scale(1 / other); } const [a, b] = pair(this, other); if (b.some(value => value === 0)) throw new RangeError('vector division by zero'); return new DenseVector(a.map((value, i) => value / b[i]!)); }
  scale(scalar: number): NDVector { finite(scalar, 'scalar'); return new DenseVector(dataOf(this).map(value => value * scalar)); }
  dot(other: NDVector): number { const [a, b] = pair(this, other); let value = 0; for (let i = 0; i < a.length; i += 1) value += a[i]! * b[i]!; return value; }
  magnitude(): number { let value = 0; for (const component of dataOf(this)) value = Math.hypot(value, component); return value; }
  normalise(): NDVector { const length = this.magnitude(); return length === 0 ? this.clone() : this.scale(1 / length); }
  normalize(): NDVector { return this.normalise(); }
  distance(other: NDVector): number { return this.subtract(other).magnitude(); }
  clone(): NDVector { return new DenseVector(dataOf(this).slice()); }
  toArray(): number[] { return Array.from(dataOf(this)); }
  map(mapper: (value: number, index: number) => number): NDVector { if (typeof mapper !== 'function') throw new TypeError('mapper must be a function'); const output = dataOf(this).map(mapper); if (Array.from(output).some(value => !Number.isFinite(value))) throw new RangeError('mapped vector values must be finite'); return new DenseVector(output); }
}
export function vecND(dimensions: number, fill = 0): NDVector { if (!Number.isSafeInteger(dimensions) || dimensions < 1 || dimensions > MAX_VECTOR_DIMENSIONS) throw new RangeError(`dimensions must be an integer from 1 to ${MAX_VECTOR_DIMENSIONS}`); finite(fill, 'fill'); return new DenseVector(new Float64Array(dimensions).fill(fill)); }
export function vectorFrom(values: ArrayLike<number>): NDVector { if (!values || !Number.isSafeInteger(values.length) || values.length < 1 || values.length > MAX_VECTOR_DIMENSIONS) throw new RangeError(`vector data must contain between 1 and ${MAX_VECTOR_DIMENSIONS} values`); const data = Float64Array.from(values); data.forEach((value, i) => finite(value, `values[${i}]`)); return new DenseVector(data); }
const sparseStorage = new WeakMap<SparseVector, Map<number, number>>();
export interface SparseVectorOptions { readonly dimensions: number; readonly entries?: ReadonlyMap<number, number> | Readonly<Record<number, number>> | readonly (readonly [number, number])[]; }
export interface SparseNDVector extends NDVector { readonly nonZeroCount: number; readonly entries: ReadonlyMap<number, number>; set(index: number, value: number): SparseNDVector; }
class SparseVector implements SparseNDVector {
  readonly dimensions: number;
  constructor(dimensions: number, entries: Map<number, number>) { this.dimensions = dimensions; sparseStorage.set(this, entries); Object.freeze(this); }
  get nonZeroCount(): number { return sparseStorage.get(this)!.size; }
  get values(): Float64Array { if (this.dimensions > MAX_VECTOR_DIMENSIONS) throw new RangeError(`Cannot materialise ${this.dimensions} sparse values; use get() or entries instead`); return Float64Array.from({ length: this.dimensions }, (_, i) => this.get(i)); }
  get entries(): ReadonlyMap<number, number> { return new Map(sparseStorage.get(this)!); }
  get(index: number): number { validateSparseIndex(index, this.dimensions); return sparseStorage.get(this)!.get(index) ?? 0; }
  set(index: number, value: number): SparseNDVector { validateSparseIndex(index, this.dimensions); finite(value, 'value'); const next = new Map(sparseStorage.get(this)!); if (value === 0) next.delete(index); else next.set(index, value); return new SparseVector(this.dimensions, next); }
  add(other: NDVector): NDVector { return sparseBinary(this, other, (a,b) => a+b); }
  subtract(other: NDVector): NDVector { return sparseBinary(this, other, (a,b) => a-b); }
  multiply(other: NDVector | number): NDVector { return typeof other === 'number' ? this.scale(other) : sparseBinary(this, other, (a,b) => a*b); }
  divide(other: NDVector | number): NDVector { if (typeof other === 'number') { finite(other, 'divisor'); if (other === 0) throw new RangeError('division by zero'); return this.scale(1/other); } if (other instanceof SparseVector && other.nonZeroCount !== other.dimensions) throw new RangeError('sparse vector division requires a non-zero denominator at every coordinate'); return sparseBinary(this, other, (a,b) => { if (b === 0) throw new RangeError('vector division by zero'); return a/b; }); }
  scale(scalar: number): NDVector { finite(scalar, 'scalar'); const out = new Map<number,number>(); for (const [i,v] of sparseStorage.get(this)!) if (v*scalar !== 0) out.set(i,v*scalar); return new SparseVector(this.dimensions,out); }
  dot(other: NDVector): number { if (other.dimensions !== this.dimensions) throw new RangeError(`Vector dimension mismatch: ${this.dimensions} !== ${other.dimensions}`); const own = sparseStorage.get(this)!; let sum = 0; if (other instanceof SparseVector) { const rhs = sparseStorage.get(other)!; const [small, large] = own.size <= rhs.size ? [own,rhs] : [rhs,own]; for (const [i,v] of small) sum += v*(large.get(i) ?? 0); } else for (const [i,v] of own) sum += v*other.get(i); return sum; }
  magnitude(): number { let result = 0; for (const value of sparseStorage.get(this)!.values()) result = Math.hypot(result,value); return result; }
  normalise(): NDVector { const m = this.magnitude(); return m === 0 ? this.clone() : this.scale(1/m); }
  normalize(): NDVector { return this.normalise(); }
  distance(other: NDVector): number { return this.subtract(other).magnitude(); }
  clone(): NDVector { return new SparseVector(this.dimensions,new Map(sparseStorage.get(this)!)); }
  toArray(): number[] { if (this.dimensions > MAX_VECTOR_DIMENSIONS) throw new RangeError(`Cannot materialise ${this.dimensions} sparse values; use entries instead`); return Array.from(this.values); }
  map(mapper: (value:number,index:number)=>number): NDVector { if (typeof mapper !== 'function') throw new TypeError('mapper must be a function'); if (this.dimensions > MAX_VECTOR_DIMENSIONS) throw new RangeError('map() over a huge sparse vector would require dense traversal'); const out = new Map<number,number>(); for (let i=0;i<this.dimensions;i+=1) { const value=mapper(this.get(i),i); finite(value,`mapped value at ${i}`); if(value!==0) out.set(i,value); } return new SparseVector(this.dimensions,out); }
}
function validateSparseIndex(index:number, dimensions:number):void { if(!Number.isSafeInteger(index)||index<0||index>=dimensions) throw new RangeError(`index must be an integer from 0 to ${dimensions-1}`); }
function sparseBinary(a:SparseVector,b:NDVector,operation:(a:number,b:number)=>number):NDVector { if(a.dimensions!==b.dimensions) throw new RangeError(`Vector dimension mismatch: ${a.dimensions} !== ${b.dimensions}`); const out=new Map<number,number>(); const keys=new Set<number>(sparseStorage.get(a)!.keys()); if(b instanceof SparseVector) for(const key of sparseStorage.get(b)!.keys()) keys.add(key); else if(b.dimensions>MAX_VECTOR_DIMENSIONS) throw new RangeError('Cannot combine a huge sparse vector with an opaque dense vector'); else for(let i=0;i<b.dimensions;i+=1) keys.add(i); for(const i of keys){const value=operation(a.get(i),b.get(i)); finite(value,`result at ${i}`); if(value!==0) out.set(i,value);} return new SparseVector(a.dimensions,out); }
export function sparseVector(options: SparseVectorOptions): SparseNDVector { if(!options||!Number.isSafeInteger(options.dimensions)||options.dimensions<1) throw new RangeError('sparse dimensions must be a positive safe integer'); const entries=new Map<number,number>(); const source=options.entries; const pairs: Iterable<readonly [number,number]> = source instanceof Map ? source : Array.isArray(source) ? source : source ? Object.entries(source).map(([i,v])=>[Number(i),v] as const) : []; for(const [index,value] of pairs){validateSparseIndex(index,options.dimensions);finite(value,`entries[${index}]`);if(value!==0)entries.set(index,value);} return new SparseVector(options.dimensions,entries); }
export const vec = Object.freeze({ nd: vecND, from: vectorFrom, sparse: sparseVector });
export function add(a: NDVector, b: NDVector): NDVector { return a.add(b); }
export function subtract(a: NDVector, b: NDVector): NDVector { return a.subtract(b); }
export function multiply(a: NDVector, b: NDVector | number): NDVector { return a.multiply(b); }
export function divide(a: NDVector, b: NDVector | number): NDVector { return a.divide(b); }
export function dot(a: NDVector, b: NDVector): number { return a.dot(b); }
export function cross(a: NDVector, b: NDVector): NDVector { if (a.dimensions !== 3 || b.dimensions !== 3) throw new RangeError('cross product requires two 3D vectors'); const [x, y, z] = a.toArray(); const [u, v, w] = b.toArray(); return vectorFrom([y! * w! - z! * v!, z! * u! - x! * w!, x! * v! - y! * u!]); }
export function magnitude(vector: NDVector): number { return vector.magnitude(); }
export function distance(a: NDVector, b: NDVector): number { return a.distance(b); }
export function normalizeVector(vector: NDVector): NDVector { return vector.normalise(); }
export function lerpVector(a: NDVector, b: NDVector, progress: number): NDVector { finite(progress, 'progress'); return a.add(b.subtract(a).scale(progress)); }
export function interpolateVector(stops: readonly NDVector[], progress: number): NDVector { if (stops.length < 2) throw new RangeError('at least two vector stops are required'); const scaled = Math.max(0, Math.min(1, progress)) * (stops.length - 1); const index = Math.min(Math.floor(scaled), stops.length - 2); return lerpVector(stops[index]!, stops[index + 1]!, scaled - index); }
export function project(vector: NDVector, onto: NDVector): NDVector { const denominator = onto.dot(onto); if (denominator === 0) return vecND(vector.dimensions); return onto.scale(vector.dot(onto) / denominator); }
export function reflect(vector: NDVector, normal: NDVector): NDVector { const unit = normal.normalise(); return vector.subtract(unit.scale(2 * vector.dot(unit))); }

export function scaleVector(vector: NDVector, scalar: number): NDVector { return vector.scale(scalar); }
export function vec1(x = 0): NDVector { return vectorFrom([x]); }
export function vec2(x = 0, y = 0): NDVector { return vectorFrom([x, y]); }
export function vec3(x = 0, y = 0, z = 0): NDVector { return vectorFrom([x, y, z]); }
export function vec4(x = 0, y = 0, z = 0, w = 0): NDVector { return vectorFrom([x, y, z, w]); }
