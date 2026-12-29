import test from 'node:test';
import assert from 'node:assert/strict';
import { vec, vecND, integrate, MAX_VECTOR_DIMENSIONS } from '../dist/esm/index.js';

test('N-dimensional vector operations work at 1D, 3D and 386D', () => {
  const one = vec.nd(1, 2);
  const three = vec.nd(3, 2);
  const large = vec.nd(386, 2);
  assert.equal(one.magnitude(), 2);
  assert.deepEqual(three.add(vecND(3, 1)).toArray(), [3, 3, 3]);
  assert.equal(large.dot(large), 1544);
  assert.equal(large.dimensions, 386);
});

test('vectors expose defensive value copies', () => {
  const vector = vec.nd(2, 1);
  const values = vector.values;
  values[0] = 99;
  assert.deepEqual(vector.toArray(), [1, 1]);
  assert.deepEqual(vector.clone().toArray(), [1, 1]);
});

test('vectors reject invalid dimensions, fills and dimension mismatches', () => {
  assert.throws(() => vec.nd(0), /dimensions/);
  assert.throws(() => vec.nd(1.5), /dimensions/);
  assert.throws(() => vec.nd(MAX_VECTOR_DIMENSIONS + 1), /dimensions/);
  assert.throws(() => vec.nd(3, Number.NaN), /finite/);
  assert.throws(() => vec.nd(2).add(vec.nd(3)), /dimension mismatch/);
});

test('semi-implicit Euler integration uses seconds and returns new vectors', () => {
  const position = vec.nd(2, 0);
  const velocity = vec.nd(2, 2);
  const acceleration = vec.nd(2, 1);
  const result = integrate(position, velocity, acceleration, 0.5);
  assert.deepEqual(result.velocity.toArray(), [2.5, 2.5]);
  assert.deepEqual(result.position.toArray(), [1.25, 1.25]);
  assert.deepEqual(position.toArray(), [0, 0]);
  assert.deepEqual(integrate(position, velocity, acceleration, 0).position.toArray(), [0, 0]);
});

test('integration rejects invalid dt and incompatible dimensions', () => {
  const a = vec.nd(2);
  assert.throws(() => integrate(a, a, a, -1), /non-negative/);
  assert.throws(() => integrate(a, vec.nd(3), a, 0.1), /dimension mismatch/);
});
