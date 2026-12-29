# API reference index

The generated declaration files under `dist/types/` are the authoritative signatures. This guide summarises the package's public entry points and links its detailed notes. The interactive documentation site is a separate project; its API index is generated from the same package declarations.

| Family | Main APIs | Entry point |
|---|---|---|
| Reactive | `velo`, `signal`, `computed`, `effect`, `batch`, `watch`, `store`, `readonly`, `transaction` | `velocex/core` |
| Maths | `clamp`, `lerp`, `inverseLerp`, `interpolate`, `normalize`, `remap`, `median`, `smoothstep`, `cubicBezier` | `velocex/math`, `velocex/motion` |
| Strings | `formatNumber`, `titleCase`, `camelCase`, `kebabCase`, `tokenize`, `slugify` | `velocex/strings` |
| Collections | `unique`, `chunk`, `groupBy`, `partition`, `range`, `deepClone`, `mergeDeep` | `velocex/collections` |
| Events | `Emitter`, `listen`, `composeDisposables` | `velocex/events` |
| N-dimensional | `vec.nd`, `vec.from`, `vec.sparse`, `vec1..vec4`, `dot`, `cross`, `project`, `reflect`, `integrate` | `velocex/nd` |
| Physics | `spring`, `velocityTracker`, `force`, `mass`, `gravity`, `friction`, `createBody`, `createSimulation` | `velocex/physics` |
| Motion | `MotionAdapter`, `V`, `animate`, `keyframes`, `ease`, `transition`, `MotionTimeline` | `velocex/motion` |
| Sequence | `MotionSequence`, `sequence`, `wait`, `parallel`, `serial`, `repeatTask` | `velocex/sequences` |
| Variations | `V`, `variation`, `mergeVariations`, `resolveVariation` | `velocex/variations` |
| Adapters | `Adapter`, `createAdapter`, `AdapterRegistry`, `AdapterResolver`, `bind`, `ReactAdapter`, `AriaAdapter`, `DOMAdapter` | `velocex/adapters` |
| React | `useVelocexMotion`, `useVelocexSequence`, `useVelo`, `useSpring`, `useReducedMotion` | `velocex/react` |
| React DOM | `DOMAdapter`, namespace capabilities, ResizeObserver and MutationObserver coordination | `velocex/react-dom` |
| React Aria | `AriaAdapter`, `ReactAriaAdapter`, `ariaCapabilities`, namespace bridges | `velocex/react-aria` |
| Interaction | `bindPress`, `bindDrag`, `bindSwipe`, `RovingFocusManager`, `reducedMotion`, `announce` | `velocex/interaction` |
| UI models | `createDisclosure`, `createTabsModel`, `createSliderModel`, `fade`, `slide`, `scale` | `velocex/ui` |
| Performance | `createFrameScheduler`, `lruCache`, `memoize`, `measure`, `createProfiler` | `velocex/performance` |
| Devtools | `createLogger`, `inspect`, `diagnoseRuntime`, `Profiler`, `profile` | `velocex/devtools` |
| CLI | `runCLI`, `parseArgs` and CLI helpers | `velocex/cli` |
| Root | Curated convenience namespace and non-conflicting commonly used APIs | `velocex` |

## Design rules

- Runtime functions validate untrusted values at API boundaries.
- Mutable resources expose a cleanup method or return an unsubscribe/dispose function.
- Immutable descriptions use frozen snapshots rather than silently retaining caller-owned mutable records.
- Functions supplied to adapters are never invoked during adapter construction.
- Core package imports do not access browser globals during import.
- The generated declaration files are part of the release surface and are checked from both ESM and CommonJS consumers. The website's module catalog is checked against the package export map; the `.d.ts` and `.d.cts` files remain authoritative for complete signatures.

## Names that intentionally differ

Scalar `distance` and `magnitude` are available from core/math and the root namespace. N-dimensional vector functions are named `vectorDistance` and `vectorMagnitude` from the root, and retain their shorter names from `velocex/nd`. Sparse vectors use `vec.sparse({ dimensions, entries })` for large finite coordinate spaces and reject dense materialisation above the dense allocation ceiling. This avoids an ambiguous root export.

The kinematics helper `calculateVelocity` returns a vector from displacement and elapsed seconds. The `velocity` export in `velocex/physics` creates a velocity tracker. These are separate concepts and are named accordingly.
