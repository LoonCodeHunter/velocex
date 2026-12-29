# Velocex examples

These examples target Velocex 0.1.0 and use its public entry-point names.

- `node/reactive-state.mjs`: signals, explicit computed dependencies, subscriptions, and cleanup.
- `vanilla/sequence.mjs`: native animation sequencing in a browser document.
- `vanilla/sparse-vector.mjs`: sparse arithmetic in a very large finite vector space.
- `motion/ExternalDriver.ts`: an explicit logging wrapper around the native Web Animations API using the external driver contract.
- `react/AnimatedPanel.tsx`: React hook integration; requires React and its types in the consuming project.
- `react-aria/AccessiblePress.tsx`: React Aria hook with Velocex motion coordination; requires the external React Aria packages.
- `react-aria/bridge.ts`: namespace-level React Aria bridge with an optional package namespace.
- `react-dom/bridge.ts`: separate React DOM client and server namespace bridge.

`demo.mjs` is the broad Node example; run it with `npm run demo` from a package checkout. The CLI lists and copies `reactive-state`, `sparse-vector`, and `interoperability` examples using `velocex examples`. `vanilla/sparse-vector.mjs` is also runnable with Node after the package build.

The browser example needs a page containing an element with `data-velocex-card` and a browser with the Web Animations API. The optional framework examples are source examples and are not compiled by the dependency-free Node test suite. Install React, React DOM, React Aria, and matching type definitions in your application before using the corresponding examples. Velocex does not bundle or replace those packages.
