import test from 'node:test';
import assert from 'node:assert/strict';
import { bind, adapt, AdapterRegistry, AdapterResolver, createAdapter, MotionAdapter } from '../dist/esm/index.js';

test('binding stores metadata and never invokes the function', () => {
  let calls = 0;
  function useExample() { calls += 1; }
  const descriptor = bind(useExample, { kind: 'hook', capabilities: ['lifecycle'] });
  assert.equal(calls, 0);
  assert.equal(descriptor.original, useExample);
  assert.equal(descriptor.kind, 'hook');
  assert.deepEqual(descriptor.capabilities, ['lifecycle']);
  const variation = descriptor.V({ idle: { opacity: 0 } });
  assert.equal(variation.idle.opacity, 0);
  assert.equal(variation.binding, descriptor);
  assert.equal(calls, 0);
  function anotherLibraryFunction() { calls += 10; }
  const chained = descriptor.bind(anotherLibraryFunction, { kind: 'function' });
  assert.equal(chained.original, anotherLibraryFunction);
  assert.equal(chained.V({ ready: { opacity: 1 } }).binding, chained);
  assert.equal(chained.adapt(anotherLibraryFunction).original, anotherLibraryFunction);
  assert.equal(calls, 0);
  assert.equal(adapt, bind);
});

test('MotionAdapter(function) creates a hook descriptor without executing it', () => {
  let calls = 0;
  function useFakeEffect() { calls += 1; }
  const descriptor = MotionAdapter(useFakeEffect);
  assert.equal(descriptor.kind, 'hook');
  assert.equal(descriptor.original, useFakeEffect);
  assert.equal(calls, 0);
});

test('adapter registry validates IDs, queries capabilities and disposes removed entries', () => {
  const registry = new AdapterRegistry();
  let disposed = 0;
  const adapter = { id: 'native-motion', capabilities: ['animation', 'dom'], dispose() { disposed += 1; } };
  registry.register(adapter);
  assert.equal(registry.get('native-motion'), adapter);
  assert.equal(registry.has('native-motion'), true);
  assert.deepEqual(registry.findByCapability('animation'), [adapter]);
  assert.throws(() => registry.register(adapter), /already registered/);
  assert.equal(registry.unregister('native-motion'), true);
  assert.equal(registry.unregister('missing'), false);
  assert.equal(disposed, 1);
});

test('custom adapters preserve optional version metadata and resolve deterministically by capability', () => {
  let setupCount = 0;
  const first = createAdapter({
    id: 'motion-v1',
    name: 'Motion adapter',
    version: '1.2.0',
    category: 'motion',
    capabilities: ['animation'],
    setup() { setupCount += 1; },
    supports: input => input === 'element',
    connect: input => ({ input })
  });
  const second = createAdapter({
    id: 'motion-v2',
    name: 'Motion adapter',
    version: '2.0.0',
    category: 'motion',
    capabilities: ['animation'],
    supports: input => input === 'element',
    connect: input => ({ input })
  });
  const resolver = new AdapterResolver();
  resolver.register(first).register(second);
  assert.equal(setupCount, 1);
  assert.equal(first.version, '1.2.0');
  assert.equal(resolver.resolve('element', 'animation'), first);
  assert.equal(resolver.resolve('element', 'missing'), undefined);
  assert.throws(() => createAdapter({ ...first, version: ' ' }), /version must be a non-empty string/);
});

test('adapter setup failures leave the registry unchanged', () => {
  const registry = new AdapterRegistry();
  let disposed = 0;
  assert.throws(() => registry.register({
    id: 'broken',
    setup() { throw new Error('setup failed'); },
    dispose() { disposed += 1; }
  }), /setup failed/);
  assert.deepEqual(registry.list(), []);
  assert.equal(disposed, 1);
});

test('registry clear disposes all adapters even when one disposer throws', () => {
  const registry = new AdapterRegistry();
  let completed = 0;
  registry.register({ id: 'bad', dispose() { throw new Error('dispose failed'); } });
  registry.register({ id: 'good', dispose() { completed += 1; } });
  assert.throws(() => registry.clear(), AggregateError);
  assert.equal(completed, 1);
  assert.equal(registry.list().length, 0);
});
