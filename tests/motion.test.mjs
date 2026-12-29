import test from 'node:test';
import assert from 'node:assert/strict';
import { MotionAdapter, MotionSequence, V, NativeDriver } from '../dist/esm/index.js';

function makeTarget() {
  const animation = {
    finished: Promise.resolve(),
    playCalls: 0,
    pauseCalls: 0,
    cancelCalls: 0,
    finishCalls: 0,
    play() { this.playCalls += 1; },
    pause() { this.pauseCalls += 1; },
    cancel() { this.cancelCalls += 1; },
    finish() { this.finishCalls += 1; }
  };
  return {
    animation,
    target: {
      animate(keyframes, options) {
        animation.keyframes = keyframes;
        animation.options = options;
        return animation;
      }
    }
  };
}

test('V creates immutable named states with typed direct access and lookup', () => {
  const states = V({ idle: { opacity: 0 }, active: { opacity: 1, scale: 1.1 } });
  assert.equal(states.active.opacity, 1);
  assert.equal(states.get('idle').opacity, 0);
  assert.equal(states.has('active'), true);
  assert.deepEqual(states.names(), ['idle', 'active']);
  assert.throws(() => states.get('missing'), /Unknown variation/);
  assert.throws(() => V({ get: { opacity: 1 } }), /Reserved/);
  assert.throws(() => V({ broken: { opacity: Number.NaN } }), /finite/);
  assert.throws(() => { states.active.opacity = 4; }, TypeError);
});

test('MotionAdapter composes configuration, variations and a native animation handle', async () => {
  const motion = MotionAdapter({ duration: 240, easing: 'ease-out', reducedMotion: 'never' });
  const variation = motion.V({ enter: { opacity: 1 } });
  let boundCalls = 0;
  const bound = motion.bind(() => { boundCalls += 1; });
  assert.equal(bound.kind, 'function');
  assert.equal(boundCalls, 0);
  const { target, animation } = makeTarget();
  const handle = motion.animate(target, variation.enter);
  await handle.finished;
  assert.equal(animation.options.duration, 240);
  assert.equal(animation.options.easing, 'ease-out');
  assert.deepEqual(animation.keyframes, [{ opacity: 1 }]);
  handle.play();
  handle.pause();
  handle.cancel();
  handle.finish();
  assert.deepEqual([animation.playCalls, animation.pauseCalls, animation.cancelCalls, animation.finishCalls], [1, 1, 1, 1]);
});

test('MotionAdapter.with inherits config and validates driver compatibility', () => {
  const motion = MotionAdapter({ duration: 300 });
  const fast = motion.with({ duration: 100 });
  assert.equal(motion.config.duration, 300);
  assert.equal(fast.config.duration, 100);
  assert.throws(() => MotionAdapter({ driver: 'custom' }), /No driver registered/);
  assert.throws(() => MotionAdapter({ duration: -1 }), /non-negative/);
  assert.throws(() => MotionAdapter({ reducedMotion: 'sometimes' }), /reducedMotion/);
});

test('MotionAdapter accepts a custom driver without calling it during setup', () => {
  const calls = [];
  const custom = {
    name: 'custom',
    animate(target, state, config) {
      calls.push({ target, state, config });
      return { finished: Promise.resolve(), play() {}, pause() {}, cancel() {}, finish() {} };
    }
  };
  const motion = MotionAdapter({ driver: 'custom' }, custom);
  assert.equal(calls.length, 0);
  const target = {};
  motion.animate(target, { opacity: 1 });
  assert.equal(calls.length, 1);
});

test('reduced-motion policy is evaluated at animation time and keeps final values', () => {
  const previousWindow = globalThis.window;
  globalThis.window = { matchMedia: () => ({ matches: true }) };
  try {
    const { target, animation } = makeTarget();
    MotionAdapter({ duration: 500, reducedMotion: 'respect' }).animate(target, { opacity: 1 });
    assert.equal(animation.options.duration, 0);
    assert.equal(animation.options.delay, 0);
    assert.deepEqual(animation.keyframes, [{ opacity: 1 }]);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('MotionAdapter rejects malformed motion values before invoking the driver', () => {
  const { target } = makeTarget();
  const motion = MotionAdapter();
  assert.throws(() => motion.animate(target, { opacity: Number.NaN }), /finite/);
  assert.throws(() => motion.animate(target, { opacity: true }), /string or number/);
});

test('NativeDriver validates DOM animation capability', () => {
  const driver = new NativeDriver();
  assert.throws(() => driver.animate({}, {}, MotionAdapter().config), /Web Animations API/);
});

test('sequence executes tasks serially and can be replayed', async () => {
  const order = [];
  const run = new MotionSequence()
    .task(async () => { order.push('first'); })
    .wait(2)
    .task(async () => { order.push('last'); });
  await run.play();
  await run.play();
  assert.deepEqual(order, ['first', 'last', 'first', 'last']);
});

test('sequence runs parallel branches concurrently', async () => {
  const events = [];
  await new MotionSequence().parallel(
    async () => { await new Promise(resolve => setTimeout(resolve, 5)); events.push('a'); },
    async () => { events.push('b'); }
  ).play();
  assert.deepEqual(events.sort(), ['a', 'b']);
});

test('sequence cancellation interrupts waits and reports AbortError', async () => {
  const run = new MotionSequence().wait(1000);
  const pending = run.play();
  setTimeout(() => run.cancel(), 5);
  await assert.rejects(pending, error => error.name === 'AbortError');
  assert.equal(run.isPlaying, false);
});

test('sequence cancellation signal reaches running tasks', async () => {
  const run = new MotionSequence().task(signal => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  }));
  const pending = run.play();
  run.cancel(new Error('stop now'));
  await assert.rejects(pending, /stop now/);
});

test('sequence rejects concurrent playback and edits while playing', async () => {
  let release;
  const run = new MotionSequence().task(() => new Promise(resolve => { release = resolve; }));
  const first = run.play();
  await new Promise(resolve => setImmediate(resolve));
  await assert.rejects(run.play(), /already playing/);
  assert.throws(() => run.wait(1), /while it is playing/);
  release();
  await first;
});

test('parallel failure aborts sibling work and propagates the original error', async () => {
  const failure = new Error('parallel failed');
  const run = new MotionSequence().parallel(
    async () => { throw failure; },
    signal => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    })
  );
  await assert.rejects(run.play(), error => error === failure);
});

test('MotionAdapter.dispose cancels sequences while they are waiting', async () => {
  const controller = MotionAdapter();
  const sequence = controller.sequence().wait(60_000);
  const playback = sequence.play();
  controller.dispose();
  await assert.rejects(playback, error => error?.name === 'AbortError');
  assert.equal(sequence.status, 'cancelled');
});
