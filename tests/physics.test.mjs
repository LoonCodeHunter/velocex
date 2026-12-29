import test from 'node:test';
import assert from 'node:assert/strict';
import { vec, velocityTracker, spring, createBody, createSimulation, force, gravity, friction, momentum } from '../dist/esm/index.js';

test('velocity tracker smooths samples and resets deterministically', () => {
  const tracker = velocityTracker({ smoothing: 1 });
  assert.equal(tracker.update(0, 16), 0);
  assert.equal(tracker.update(16, 16), 1000);
  assert.equal(tracker.samples.length, 2);
  tracker.reset(); assert.equal(tracker.value, 0); assert.equal(tracker.samples.length, 0);
});

test('spring converges toward its target and snaps inside precision', () => {
  const driver = spring({ stiffness: 240, damping: 28, mass: 1, precision: 0.002 });
  driver.setTarget(10);
  for (let i = 0; i < 1200 && !driver.state.done; i += 1) driver.step(1 / 120);
  assert.equal(driver.state.done, true);
  assert.equal(driver.state.position, 10);
  assert.equal(driver.state.velocity, 0);
});

test('spring remains stable for stiff settings and rejects unbounded or non-finite steps', () => {
  const stiff = spring({ stiffness: 100_000, damping: 40 });
  stiff.setTarget(1);
  const state = stiff.step(1 / 60);
  assert.ok(Number.isFinite(state.position));
  assert.ok(Number.isFinite(state.velocity));
  assert.ok(Math.abs(state.position) < 2);

  const extreme = spring({ stiffness: 1e12, damping: 0 });
  extreme.setTarget(1);
  assert.throws(() => extreme.step(1), /too many integration substeps/);

  const overflow = spring({ stiffness: 220, damping: 24 });
  overflow.setTarget(-1e308);
  assert.throws(() => overflow.step(1 / 60), /non-finite state/);
  assert.equal(Number.isFinite(overflow.state.position), true);
});

test('physics bodies integrate forces and simulations coordinate multiple bodies', () => {
  const first = createBody({ position: vec.nd(2), mass: 2 });
  const second = createBody({ position: vec.nd(2, 1), mass: 1 });
  first.applyForce(vec.nd(2, 4));
  const simulation = createSimulation(); simulation.add(first); simulation.add(second);
  simulation.step(0.1);
  assert.ok(first.velocity.values[0] > 0);
  assert.equal(simulation.bodies.length, 2);
  assert.equal(simulation.remove(second), true);
  simulation.reset();
  assert.deepEqual(first.position.toArray(), [0, 0]);
});

test('force, gravity, momentum and friction validate physical units', () => {
  assert.deepEqual(force({ mass: 2, acceleration: vec.nd(2, 3) }).toArray(), [6, 6]);
  assert.deepEqual(gravity(2, 9.8, 1).toArray(), [0, 9.8]);
  assert.deepEqual(momentum(2, vec.nd(2, 3)).toArray(), [6, 6]);
  assert.ok(friction(vec.nd(2, 1), 1, 0.25).magnitude() < Math.sqrt(2));
  assert.throws(() => spring({ stiffness: -1 }), /positive/);
});
