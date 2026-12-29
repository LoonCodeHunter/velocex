# Adapter interoperability

## Generic adapter contract

A Velocex adapter has a stable ID, name, optional version metadata, category, capability list, a runtime `supports()` check, a `connect()` operation, optional synchronous `setup()`, and optional `dispose()` lifecycle hook. `createAdapter()` validates adapter metadata. Registering an adapter runs its setup before adding it to the registry; if setup throws, the adapter is not registered and disposal is attempted to clean up partial setup. Duplicate IDs are rejected, and unregistering or clearing entries invokes disposal.

`AdapterResolver` filters by capability and input support. When multiple adapters match, it selects the first registered adapter, so resolution is deterministic. Version strings are descriptive metadata; Velocex does not compare or negotiate versions.

```ts
import { AdapterRegistry, createAdapter } from 'velocex/adapters';

let ready = false;
const adapter = createAdapter({
  id: 'dom-motion',
  name: 'DOM motion target',
  version: '1.0.0',
  category: 'motion',
  capabilities: ['animation-target'],
  setup() { ready = true; },
  supports(input): input is Element { return ready && input instanceof Element; },
  connect(element) { return { element, connected: element.isConnected }; },
  dispose() { ready = false; }
});

const registry = new AdapterRegistry();
registry.register(adapter);
const target = registry.findByCapability('animation-target')[0]?.connect(document.body);
```

## Function and hook descriptors

`bind(fn)` and `MotionAdapter(fn)` create descriptors. They store the original function and metadata but never call the function. This is important for React hooks: hooks must only execute in valid component or custom-hook render paths.

```ts
const binding = MotionAdapter(useEffect);
const named = binding.bind(useMemo, { kind: 'hook', capabilities: ['memoization'] });
const states = named.V({ ready: { opacity: 1 } });
```

## Namespace bridges

`ReactAdapter(ReactNamespace)`, `DOMAdapter({ dom, client, server, static })` and `AriaAdapter({ components, hooks, packages })` preserve the supplied external namespace objects and detect the exports present in that installed version. They do not clone or reimplement external APIs.

The React bridge also exposes `subscribe(signal, notify)` for Velocex signals. The DOM bridge coordinates ResizeObserver and MutationObserver lifecycles and binds elements as animation targets. The Aria bridge keeps React Aria component, hook and package namespaces separate. `ariaCapabilities(input)` reports the capabilities discovered from the supplied namespaces; without an input it reports an empty list rather than implying that any React Aria feature is installed.

## Motion drivers

`createMotionDriver(name, animate, animateKeyframes?)` adapts user-provided imperative engine operations to Velocex's `MotionDriver` contract. The third callback is optional: only provide it when the external engine really executes the supplied frame sequence. The external driver still owns animation execution. Map cancel, pause, play, finish and completion semantics honestly; do not advertise lifecycle methods that the external engine does not support.

```ts
const runtime = MotionAdapter();
runtime.register('custom', customDriver);
const custom = runtime.useDriver('custom');
```

Velocex 0.1.0 includes the native Web Animations driver and the generic bridge contract. Dedicated official GSAP, Motion, Framer Motion and React Spring drivers are not included or certified.

## Resource ownership

Adapters should document ownership of listeners, observers, animation handles and external resources. Disposal should be idempotent. A controller's `dispose()` cancels active handles and releases its driver reference.
