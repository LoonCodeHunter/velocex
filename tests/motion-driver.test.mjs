import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotionDriver } from '../dist/esm/motion-driver/index.js';
import { keyframes } from '../dist/esm/index.js';

const config = { driver: 'external', duration: 100, delay: 0, easing: 'linear', reducedMotion: 'never', adaptive: false };

test('external motion driver forwards lifecycle controls and completion', async () => {
  const calls = [];
  let complete;
  const driver = createMotionDriver('external', (_target, state, options) => {
    calls.push({ state, options });
    return {
      finished: new Promise(resolve => { complete = resolve; }),
      play() { calls.push('play'); },
      pause() { calls.push('pause'); },
      cancel() { calls.push('cancel'); },
      finish() { calls.push('finish'); complete(); }
    };
  });
  const handle = driver.animate({ id: 'fake-target' }, { opacity: 1 }, config);
  await new Promise(resolve => setImmediate(resolve));
  handle.play();
  handle.pause();
  assert.deepEqual(calls.slice(1), ['play', 'pause']);
  handle.finish();
  await handle.finished;
  assert.ok(calls.includes('finish'));
  assert.equal(calls[0].options.duration, 100);
});

test('external motion driver rejects its completion promise on cancellation', async () => {
  let cancelled = false;
  let finishExternal;
  const driver = createMotionDriver('external', () => ({
    finished: new Promise(resolve => { finishExternal = resolve; }),
    cancel() { cancelled = true; }
  }));
  const handle = driver.animate({}, { opacity: 0 }, config);
  await new Promise(resolve => setImmediate(resolve));
  handle.cancel();
  await assert.rejects(handle.finished, { name: 'AbortError' });
  assert.equal(cancelled, true);
  finishExternal?.();
});

test('external drivers opt into keyframes with an explicit execution callback', async () => {
  let received;
  const driver = createMotionDriver(
    'external',
    () => ({ finished: Promise.resolve() }),
    (_target, frames, options) => {
      received = { frames, options };
      return { finished: Promise.resolve() };
    }
  );
  assert.equal(typeof driver.animateKeyframes, 'function');
  const animationFrames = keyframes({ opacity: 0 }, { opacity: 1 });
  await driver.animateKeyframes({}, animationFrames, config).finished;
  assert.deepEqual(received.frames, animationFrames);
  assert.equal(received.options.duration, 100);

  const withoutKeyframes = createMotionDriver('plain', () => ({ finished: Promise.resolve() }));
  assert.equal(withoutKeyframes.animateKeyframes, undefined);
});
