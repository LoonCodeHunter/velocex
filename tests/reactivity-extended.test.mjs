import test from 'node:test';
import assert from 'node:assert/strict';
import { signal, batch, effect, watch, store, readonly, schema, schemaField } from '../dist/esm/index.js';

test('batch defers notifications until the transaction completes', () => {
  const value = signal(0); const seen = [];
  value.subscribe(next => seen.push(next));
  batch(() => { value.value = 1; value.value = 2; assert.deepEqual(seen, []); });
  assert.deepEqual(seen, [1, 2]);
  value.dispose();
});

test('effect coalesces dependency changes during batch and disposes', () => {
  const value = signal(1); const seen = [];
  const watcher = effect(() => seen.push(value.value * 2), [value]);
  batch(() => { value.value = 2; value.value = 3; value.value = 4; });
  assert.deepEqual(seen, [2, 8]);
  watcher.dispose(); value.value = 5;
  assert.deepEqual(seen, [2, 8]); value.dispose();
});

test('watch provides previous and current values and supports equality', () => {
  const value = signal('a'); const seen = [];
  const stop = watch(value, (next, previous) => seen.push([previous, next]));
  value.value = 'b'; value.value = 'b'; value.value = 'c'; stop(); value.value = 'd';
  assert.deepEqual(seen, [['a', 'b'], ['b', 'c']]); value.dispose();
});

test('store produces immutable snapshots and read-only facades', () => {
  const state = store({ count: 1, label: 'one' }); const facade = readonly(state);
  state.patch({ count: 2 }); state.update(current => ({ ...current, label: 'two' }));
  assert.deepEqual(facade.value, { count: 2, label: 'two' });
  assert.equal(Object.isFrozen(facade.value), true);
  state.dispose();
});

test('schema validates object shapes, optional fields and unexpected keys', () => {
  const user = schema({ name: schemaField.string({ minLength: 2 }), age: schemaField.number({ min: 0, integer: true }), nickname: schemaField.optional(schemaField.string()) });
  assert.equal(user.parse({ name: 'Ada', age: 36 }).name, 'Ada');
  const result = user.validate({ name: 'A', age: -1, extra: true });
  assert.equal(result.success, false);
  assert.ok(result.errors.some(error => error.path === 'name'));
  assert.ok(result.errors.some(error => error.path === 'extra'));
  assert.throws(() => user.parse({ name: 'A', age: -1 }), /Schema validation failed/);
});
