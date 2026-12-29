import test from 'node:test';
import assert from 'node:assert/strict';
import { MotionAdapter, MotionTimeline, V, cubicBezier, ease, frame, keyframes, resolveEasing, stagger, transition } from '../dist/esm/index.js';
function fakeTarget() { return { calls: [], animate(frames, options) { const state = { finished: Promise.resolve(), cancel() {}, play() {}, pause() {}, finish() {}, reverse() {} }; this.calls.push({ frames, options, state }); return state; } }; }

test('motion controller adds spring and velocity helpers and shares driver lifecycle safely', () => {
  const motion = MotionAdapter(); const child = motion.with({ duration: 50 });
  assert.equal(child.config.duration, 50);
  assert.equal(typeof motion.spring().step, 'function');
  assert.equal(typeof motion.velocity().update, 'function');
  motion.dispose(); assert.equal(child.disposed, false); child.dispose();
});

test('motion sequences can animate named variations and replay', async () => {
  const target = fakeTarget(); const motion = MotionAdapter({ reducedMotion: 'never' });
  const states = V({ hidden: { opacity: 0 }, visible: { opacity: 1 } });
  const sequence = motion.sequence().variation(target, states, 'visible').wait(1).animate(target, states.hidden);
  await sequence.play();
  assert.equal(target.calls.length, 2);
  assert.equal(sequence.status, 'completed');
});

test('timeline schedules, pauses, resumes and cancels native handles', async () => {
  const target = fakeTarget(); const motion = MotionAdapter({ reducedMotion: 'never' });
  const timeline = motion.timeline().add(target, { opacity: 1 }, { at: 0, duration: 1 }).wait(2).add(target, { opacity: 0 }, { at: 3, duration: 1 });
  const running = timeline.play();
  timeline.pause(); timeline.resume(); await running;
  assert.equal(target.calls.length, 2);
  const cancellable = motion.timeline().add(target, { opacity: 0 }, { at: 5000 });
  const pending = cancellable.play(); cancellable.cancel(); await assert.rejects(pending, /cancelled/i);
});

test('keyframes validate state and offsets and execute through the native driver', async () => {
  const target = fakeTarget();
  const motion = MotionAdapter({ reducedMotion: 'never', duration: 240 });
  const animationFrames = keyframes(
    frame({ opacity: 0 }, 0),
    { state: { opacity: 0.5 }, offset: 0.4, easing: 'ease-in' },
    { opacity: 1 }
  );
  await motion.animateKeyframes(target, animationFrames).finished;
  assert.deepEqual(target.calls[0].frames, [
    { opacity: 0, offset: 0 },
    { opacity: 0.5, offset: 0.4, easing: 'ease-in' },
    { opacity: 1, offset: 1 }
  ]);
  assert.equal(target.calls[0].options.duration, 240);
  assert.deepEqual(keyframes({ state: 'running' }, { state: 'done' }).map(item => item.state), [
    { state: 'running' },
    { state: 'done' }
  ]);
  assert.throws(() => frame({ opacity: 1 }, 1.1), /offset/);
  assert.throws(() => keyframes({ opacity: Number.NaN }, { opacity: 1 }), /finite/);
  assert.throws(() => keyframes({ state: { opacity: 0 }, offset: 0.8 }, { state: { opacity: 1 }, offset: 0.2 }), /ordered/);
  motion.dispose();
});

test('keyframe timelines route frames through the controller and preserve pause time', async () => {
  const target = fakeTarget();
  const motion = MotionAdapter({ reducedMotion: 'never' });
  const timeline = motion.timeline().addKeyframes(target, keyframes({ opacity: 0 }, { opacity: 1 }), { duration: 1 });
  await timeline.play();
  assert.equal(target.calls.length, 1);
  assert.deepEqual(target.calls[0].frames, [{ opacity: 0, offset: 0 }, { opacity: 1, offset: 1 }]);

  let animationStartedAt = 0;
  const runner = {
    animate() {
      animationStartedAt = Date.now();
      return { finished: Promise.resolve(), play() {}, pause() {}, cancel() {}, finish() {} };
    }
  };
  const pausedTimeline = new MotionTimeline(runner).add({}, { opacity: 1 }, { at: 80, duration: 1 });
  const start = Date.now();
  const pending = pausedTimeline.play();
  await new Promise(resolve => setTimeout(resolve, 10));
  pausedTimeline.pause();
  await new Promise(resolve => setTimeout(resolve, 75));
  pausedTimeline.resume();
  await pending;
  assert.ok(animationStartedAt - start >= 130, `animation started too early: ${animationStartedAt - start}ms`);
  const controllerTimeline = motion.timeline().add(target, { opacity: 0 }, { at: 5_000 });
  const controllerPlayback = controllerTimeline.play();
  await assert.rejects(controllerTimeline.play(), /already playing/);
  motion.cancel();
  await assert.rejects(controllerPlayback, error => error?.name === 'AbortError');
  motion.dispose();
});

test('custom motion drivers fail clearly when keyframes are unsupported', () => {
  const driver = {
    name: 'custom',
    animate() { return { finished: Promise.resolve(), play() {}, pause() {}, cancel() {}, finish() {} }; }
  };
  const motion = MotionAdapter({ driver: 'custom' }, driver);
  assert.throws(() => motion.animateKeyframes({}, keyframes({ opacity: 0 }, { opacity: 1 })), /does not support keyframe animations/);
  motion.dispose();
});

test('MotionAdapter driver bindings retain explicit keyframe support', async () => {
  const target = {};
  const calls = [];
  const driver = MotionAdapter.createDriver({
    name: 'bound',
    animate: () => ({ finished: Promise.resolve(), play() {}, pause() {}, cancel() {}, finish() {} }),
    animateKeyframes: (_target, frames) => {
      calls.push(frames);
      return { finished: Promise.resolve(), play() {}, pause() {}, cancel() {}, finish() {} };
    }
  });
  const motion = MotionAdapter({ driver: 'bound' }, driver);
  const animationFrames = keyframes({ opacity: 0 }, { opacity: 1 });
  await motion.animateKeyframes(target, animationFrames).finished;
  assert.deepEqual(calls, [animationFrames]);
  motion.dispose();
});

test('timing helpers validate configurations and calculate stagger offsets', () => {
  assert.equal(cubicBezier(0.2, 0, 0, 1)(0), 0);
  assert.equal(ease.easeInOut(0.5), 0.5);
  assert.throws(() => ease.linear(Number.POSITIVE_INFINITY), /finite/);
  assert.throws(() => resolveEasing(() => Number.NaN)(0.5), /finite/);
  assert.deepEqual(stagger(3, 20, 10), [10, 30, 50]);
  assert.equal(transition({ duration: 100 }).duration, 100);
  assert.throws(() => stagger(-1, 20), /stagger/);
});
