# Velocex

<p align="center">
  <img src="./favicon.svg" alt="Velocex icon" width="72">
</p>

<p align="center"><strong>Keep your stack. Connect the moving parts.</strong></p>

Velocex is a framework-independent TypeScript toolkit for coordinating reactive state, numerical data, physics, motion, and integrations. Use it alongside the renderer, accessibility library, or animation engine your application already relies on.

Core runtime dependencies: **zero**. React support is optional; React, React DOM, React Aria, and third-party animation engines remain application-owned.

## Install

```sh
npm install velocex
```

## Quick start

```ts
import { signal, computed } from 'velocex/core';

const quantity = signal(2);
const total = computed(() => quantity.value * 12, [quantity]);

quantity.value = 3;
console.log(total.value); // 36

total.dispose();
quantity.dispose();
```

Computed values use explicit dependencies. Subscriptions notify synchronously, and disposable values make cleanup part of the API.

## What it helps you build

- **Reactive state:** signals, computed values, stores, batches, constraints, schemas, and tables.
- **Numerical features:** scalar math, dense and sparse finite-dimensional vectors, matrices, and integration.
- **Physics:** springs, forces, bodies, and velocity tracking.
- **Motion workflows:** variations, animation sequences, timelines, and a native Web Animations driver.
- **Interoperability:** typed adapter lifecycles and capability-based bridges around libraries you supply.

Velocex coordinates these systems; it is not a component framework, renderer, or replacement for a specialist animation engine. The native Web Animations driver and generic external-driver contract are implemented. Dedicated certified drivers for GSAP, Motion, Framer Motion, and React Spring are not included.

## Public imports

Import only the entry points your application needs. The package provides ESM, CommonJS, and TypeScript declaration exports.

| Import | Purpose |
|---|---|
| `velocex` | Curated root API and `vc` convenience namespace |
| `velocex/core` | Signals, computed values, stores, constraints, schemas, and tables |
| `velocex/math` | Scalar mathematics |
| `velocex/nd` | Dense/sparse vectors, matrices, and integration |
| `velocex/physics` | Springs, forces, bodies, and velocity tracking |
| `velocex/motion` | Motion controllers, keyframes, variations, sequences, and timelines |
| `velocex/sequences` | Standalone asynchronous task sequences |
| `velocex/variations` | Immutable named variations |
| `velocex/adapters` | Adapter contracts, registries, resolvers, and bindings |
| `velocex/motion-driver` | Generic external motion-driver contracts |
| `velocex/react` | Optional React hooks; React remains app-owned |
| `velocex/react-dom` | React DOM namespace and lifecycle bridge |
| `velocex/react-aria` | React Aria namespace bridge |
| `velocex/interaction` | DOM interaction and accessibility helpers |
| `velocex/ui` | Framework-independent UI state models |
| `velocex/performance` | Scheduling, measurement, and memoization |
| `velocex/devtools` | Diagnostics, inspection, and profiling |
| `velocex/strings`, `velocex/collections`, `velocex/events`, `velocex/geometry` | Focused utility families |
| `velocex/cli` | CLI library exports |

## Adapters and integrations

An adapter connects a Velocex capability to an API supplied by your application. It can validate capabilities, manage setup and cleanup, and resolve matching adapters deterministically. It does not copy or silently replace the external library.

```ts
import * as React from 'react';
import { ReactAdapter } from 'velocex/adapters';

const react = ReactAdapter(React);
if (!react.supports('hooks')) {
  throw new Error('The supplied React namespace does not expose hooks');
}
```

Constructing this bridge does not execute hooks. Call React hooks only from a function component or custom hook. React continues to own rendering, and React Aria continues to own accessibility semantics.

## Motion example

```ts
import { MotionAdapter, frame, keyframes } from 'velocex/motion';

const element = document.querySelector<HTMLElement>('#panel');
if (!element) throw new Error('Missing #panel');

const motion = MotionAdapter({ duration: 240, easing: 'ease-out' });
const entrance = keyframes(
  frame({ opacity: 0, transform: 'translateY(8px)' }, 0),
  frame({ opacity: 1, transform: 'translateY(0)' }, 1)
);

await motion.animateKeyframes(element, entrance).finished;
await motion.timeline()
  .addKeyframes(element, entrance, { at: 0, duration: 240 })
  .add(element, { transform: 'translateY(0)' }, { at: 240 })
  .play();
motion.dispose();
```

The default driver uses the Web Animations API. Use `animateKeyframes()` or `timeline().addKeyframes()` for explicit keyframe execution; custom drivers can opt in by implementing `animateKeyframes()`. Respect reduced-motion preferences and dispose of controllers when their owner is finished. See the [motion guide](./docs/motion.md) for cancellation, timelines, and driver behavior.

## CLI

The `velocex` CLI can initialize a project, configure optional integrations, copy examples, inspect capabilities, and run package checks.

```sh
velocex --help
velocex examples
velocex doctor
```

From a source checkout, run it with `node bin/velocex.mjs --help`. The [CLI guide](./docs/cli.md) documents each command and its effects.

## Documentation

| Guide | Topic |
|---|---|
| [API reference](./docs/api-reference.md) | Public imports and naming |
| [Architecture](./docs/architecture.md) | Package layers and dependency direction |
| [Adapters](./docs/adapters.md) | Capabilities, resolution, and lifecycle |
| [Motion](./docs/motion.md) | Drivers, sequences, timelines, and cancellation |
| [Physics](./docs/physics.md) | Numerical integration and physics helpers |
| [Sparse vectors](./docs/sparse-vectors.md) | Large finite-dimensional data |
| [React](./docs/react.md) | Optional hooks and namespace bridge |
| [React DOM](./docs/react-dom.md) | Renderer namespaces and DOM lifecycles |
| [React Aria](./docs/react-aria.md) | Capability detection without replacing semantics |
| [Accessibility](./docs/accessibility.md) | Reduced motion, focus, and announcements |
| [Performance](./docs/performance.md) | Measurement and optimization helpers |
| [Testing](./docs/testing.md) | Test coverage and remaining browser checks |
| [Future integrations](./docs/future-integrations.md) | Supported behavior and explicit limitations |
| [Originality](./docs/originality.md) | Third-party boundaries |
| [Roadmap](./docs/roadmap.md) | Quality gates and planned work |
| [Examples](./examples/README.md) | Runnable core examples and optional integrations |

The interactive documentation site is maintained in the separate `velocex-website` project, intended for `https://velocexmotion.github.io/`. The Pages repository/site may not yet be available; its source is developed separately and does not ship in this npm package.

## LICENSE

The package is licensed under the [MIT License](./LICENSE).
