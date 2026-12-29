# Testing strategy

## Local automated checks

1. Unit tests cover pure numerical, string, collection, schema, state, event, physics and model utilities.
2. Motion tests cover variation immutability, custom drivers, Web Animations API test doubles, pause/cancel paths, parallel failure and sequence replay.
3. SSR test imports root ESM while `window` is guarded by a throwing getter.
4. Type consumers compile in ESM/browser, Node-only and CommonJS modes.
5. Package check imports ESM and requires CommonJS for each non-React entry point and confirms `.d.ts`/`.d.cts` files exist.
6. Release gate: inspect `npm pack --dry-run`, then install the packed archive into a clean consumer folder and test both `import` and `require` before publishing.

## Browser matrix still required

Before a production release, test Chromium, Firefox and WebKit for animation cancellation, fill behaviour, reverse/seek, detached targets, page visibility, prefers-reduced-motion, pointer capture and event cleanup. Test keyboard navigation and live region announcements with assistive technologies.

## React matrix still required

Run the React hook suite using the exact supported React versions and renderer. Include React Strict Mode, unmount during animation, rapid reconfiguration, SSR/hydration and a React Aria control integration. The optional React entry is not runtime-certified by the dependency-free Node tests.

## Benchmark methodology

`benchmarks/run.mjs` streams a deterministic corpus of numeric vectors. It reports environment and timings for vector creation, dot products and integration. Results are descriptive, not absolute pass/fail performance claims across machines.
