import test from 'node:test';
import assert from 'node:assert/strict';
import {
  velo, signal, computed, clamp, lerp, ifElse, table, constrain
} from '../dist/esm/index.js';

test('signals notify only on Object.is changes and unsubscribe cleanly', () => {
  const value = velo(1);
  const received = [];
  const stop = value.subscribe(next => received.push(next));
  value.value = 1;
  value.value = 2;
  stop();
  value.value = 3;
  assert.deepEqual(received, [2]);
  assert.equal(signal, velo);
  value.dispose();
  assert.throws(() => { value.value = 4; }, /disposed/);
});

test('signal queues re-entrant writes and honours unsubscribe during notification', () => {
  const value = velo(0);
  const seen = [];
  let stopSecond;
  value.subscribe(next => {
    seen.push(`first:${next}`);
    if (next === 1) {
      value.value = 2;
      stopSecond();
    }
  });
  stopSecond = value.subscribe(next => seen.push(`second:${next}`));
  value.value = 1;
  assert.deepEqual(seen, ['first:1', 'first:2']);
});

test('signal isolates subscriber errors and reports them after all listeners run', () => {
  const value = velo(0);
  const seen = [];
  value.subscribe(() => { throw new Error('listener failed'); });
  value.subscribe(next => seen.push(next));
  assert.throws(() => { value.value = 1; }, AggregateError);
  assert.deepEqual(seen, [1]);
});

test('computed updates from explicit dependencies and disposes its subscriptions', () => {
  const source = velo(4);
  const triple = computed(() => source.value * 3, [source]);
  const observed = [];
  triple.subscribe(next => observed.push(next));
  source.value = 5;
  assert.equal(triple.value, 15);
  triple.dispose();
  source.value = 6;
  assert.equal(triple.value, 15);
  assert.deepEqual(observed, [15]);
  assert.throws(() => triple.subscribe(() => {}), /disposed/);
});

test('computed validates dependencies and cleans up if setup fails', () => {
  const source = velo(1);
  assert.throws(() => computed(() => 1, [source, null]), /subscribable/);
  source.dispose();
});

test('scalar maths validates ranges and finite values', () => {
  assert.equal(clamp(8, 0, 3), 3);
  assert.equal(clamp(-1, 0, 3), 0);
  assert.equal(lerp(0, 100, 0.5), 50);
  assert.equal(lerp(0, 10, 2), 20);
  assert.throws(() => clamp(Number.NaN, 0, 1), /finite/);
  assert.throws(() => clamp(0, 2, 1), /less than or equal/);
  assert.throws(() => lerp(0, 1, Infinity), /finite/);
});

test('ifElse evaluates only the selected branch', () => {
  const calls = [];
  assert.equal(ifElse(() => true, () => { calls.push('yes'); return 1; }, () => { calls.push('no'); return 2; }), 1);
  assert.deepEqual(calls, ['yes']);
  assert.throws(() => ifElse(() => 1, () => 1, () => 2), /boolean/);
});

test('table snapshots are defensive, reactive and disposable', () => {
  const rows = table([{ id: 1, label: 'one' }]);
  const notifications = [];
  const stop = rows.subscribe(next => notifications.push(next.length));
  const snapshot = rows.rows;
  assert.throws(() => { snapshot[0].label = 'changed outside'; }, TypeError);
  rows.insert({ id: 2, label: 'two' });
  assert.equal(rows.rows[0].label, 'one');
  assert.deepEqual(notifications, [2]);
  stop();
  rows.dispose();
  assert.throws(() => rows.insert({ id: 3, label: 'three' }), /disposed/);
});

test('table rejects non-record rows and bad listeners', () => {
  assert.throws(() => table([null]), /plain object/);
  const rows = table([]);
  assert.throws(() => rows.subscribe(null), /listener/);
  rows.dispose();
});

test('constrain tracks and clamps a numeric signal', () => {
  const source = velo(3);
  const safe = constrain(source, { min: 0, max: 5 });
  assert.equal(safe.value, 3);
  source.value = 9;
  assert.equal(safe.value, 5);
  source.value = -3;
  assert.equal(safe.value, 0);
  safe.dispose();
  source.value = 4;
  assert.equal(safe.value, 0);
  assert.throws(() => constrain(source, { min: 2, max: 1 }), /less than or equal/);
});


test('table queues inserts made from inside a listener', () => {
  const rows = table([]);
  const seen = [];
  rows.subscribe(snapshot => {
    seen.push(snapshot.length);
    if (snapshot.length === 1) rows.insert({ id: 2 });
  });
  rows.insert({ id: 1 });
  assert.deepEqual(seen, [1, 2]);
});
