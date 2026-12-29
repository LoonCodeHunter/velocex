import test from 'node:test';
import assert from 'node:assert/strict';
import { formatNumber, camelCase, kebabCase, tokenize, unique, chunk, groupBy, deepClone, Emitter, shape, createDisclosure, createTabsModel, createSliderModel, ease, cubicBezier, lruCache, memoize, measure, createLogger, diagnoseRuntime, inspect, profile, profileReport, point, rect, containsPoint, intersects } from '../dist/esm/index.js';

test('string formatting, transformation and token positions are stable', () => {
  assert.equal(formatNumber(12345.678, { decimals: 1 }), '12,345.7');
  assert.equal(camelCase('hello-world'), 'helloWorld');
  assert.equal(kebabCase('HelloWorld'), 'hello-world');
  const tokens = tokenize('move 12px');
  assert.deepEqual(tokens.map(token => token.type), ['word', 'whitespace', 'number', 'word']);
  assert.equal(tokens[2].start, 5);
});

test('collections group, chunk and deep-clone without mutating the source', () => {
  assert.deepEqual(unique([1, 1, 2]), [1, 2]);
  assert.deepEqual(chunk([1, 2, 3], 2), [[1, 2], [3]]);
  assert.deepEqual([...groupBy(['a', 'bb', 'c'], value => value.length)], [[1, ['a', 'c']], [2, ['bb']]]);
  const original = { nested: { value: 1 } }; const copy = deepClone(original); copy.nested.value = 2;
  assert.equal(original.nested.value, 1);
});

test('event emitter supports once, unsubscribe and listener failure aggregation', () => {
  const events = new Emitter(); let calls = 0;
  events.once('ready', () => calls++); events.emit('ready', undefined); events.emit('ready', undefined);
  assert.equal(calls, 1);
  events.on('fail', () => { throw new Error('listener'); });
  assert.throws(() => events.emit('fail', undefined), AggregateError);
});

test('geometry helpers handle containment and rectangle intersections', () => {
  const box = rect(0, 0, 10, 10);
  assert.equal(containsPoint(box, point(5, 5)), true);
  assert.equal(intersects(box, rect(9, 9, 2, 2)), true);
  assert.equal(shape.center(box).x, 5);
});

test('UI state models remain framework-independent and validated', () => {
  const disclosure = createDisclosure(); disclosure.toggle(); assert.equal(disclosure.expanded, true);
  const tabs = createTabsModel(['one', 'two'], 'one'); tabs.next(); assert.equal(tabs.selected, 'two');
  const slider = createSliderModel({ min: 0, max: 10, step: 2, value: 3 }); slider.increment(); assert.equal(slider.value, 6);
});

test('easing, memoization, measurements and diagnostics return useful reports', () => {
  assert.equal(ease.linear(0.25), 0.25);
  assert.ok(cubicBezier(0.2, 0, 0, 1)(0.5) > 0.5);
  const cache = lruCache(2); cache.set('a', 1); cache.set('b', 2); cache.get('a'); cache.set('c', 3); assert.equal(cache.has('b'), false);
  let calls = 0; const cached = memoize((value) => { calls++; return value * 2; }); cached(2); cached(2); assert.equal(calls, 1);
  assert.equal(measure('sync', () => 5).value, 5);
  const logger = createLogger(); logger.info('ready'); assert.equal(logger.records().length, 1);
  assert.equal(typeof diagnoseRuntime().ok, 'boolean');
  assert.equal(inspect({ id: 'sample' }).count, 1);
  const token = profile('unit'); assert.ok(token.end() >= 0); assert.ok(Boolean(profileReport().unit));
});
