# Velocex architecture

Velocex is arranged as six cooperating layers. The package is distributed as one npm package with strict module boundaries and public subpath exports.

## Core

Core contains framework-free primitives: numerical functions, string utilities, schemas, collections, signals, computed values, stores, event emitters, tables and constraints. It must remain importable from Node.js and SSR without reading `window` or `document` during module evaluation.

## Engine

The engine contains the execution systems that turn data into time-based behaviour: motion drivers, animation handles, keyframes, easing, sequences, timelines, velocity estimation, spring integration and physics bodies. It owns orchestration and lifecycle, while the selected renderer/driver owns the actual animation implementation.

## Interaction

Interaction modules bind pointer and keyboard events, track drag/swipe/press/hover, provide roving focus, announce status and read reduced-motion preference. They are imperative DOM helpers with explicit `dispose()` functions. They do not create application markup or take over a component framework.

## UI

The initial UI layer consists of reusable transition/effect definitions and framework-independent state models for disclosure, tabs and sliders. It deliberately does not ship an unrequested suite of JSX components. Real component packages can be layered on later with accessible semantics and tested focus behaviour.

## Integration

Adapters use an ID/category/capability contract. Function/hook descriptors store metadata but do not invoke the external function. The React subpath is optional and contains real hooks that invoke React's hooks in valid component/custom-hook contexts. The React DOM and React Aria subpaths preserve the supplied package namespaces and detect the exports present in the installed version; they do not import, clone or replace those libraries.

## Developer

Developer tooling includes a logger, object inspector, runtime diagnostics, profiler, frame scheduler, cache/memoization tools and a Node CLI. These tools are separate subpaths to keep the root runtime simple.

## Dependency direction

Core does not import React, React DOM, React Aria, Motion, GSAP or any rendering framework. Engine depends on core, but core never depends on engine. UI and interaction may use core contracts. Integrations depend on Velocex contracts and optional external peers. Devtools may inspect public metadata but must not mutate private state.

## Public entry points

`package.json` uses conditional `exports` for ESM and CommonJS. Each exported subpath has a TypeScript declaration counterpart for each module system. `scripts/build.mjs` rebuilds all three output trees from `src/` and creates a build manifest. The root export list is curated to prevent conflicting same-name exports such as scalar and vector distance functions.

The interactive documentation website is a separate companion project. Website dependencies, generated pages, and its vendored package snapshot are not part of this package's runtime or npm archive.
