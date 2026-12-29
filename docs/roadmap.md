# Roadmap

## 0.1.0 development foundation

- Framework-independent reactive primitives, math, constraints, schemas and tables.
- Dense and sparse finite-dimensional vectors, matrices and numerical integration.
- Physics helpers, springs and velocity tracking.
- Native Web Animations driver, external driver contract, variations, sequences and timelines.
- Capability-aware React, React DOM and React Aria namespace bridges.
- Adapter registry, performance utilities, diagnostics and CLI.
- ESM, CommonJS and dual-mode declaration output.

## Next quality gates

1. Browser-level React and React DOM lifecycle tests across the supported React version matrix.
2. React Aria compatibility tests and keyboard/focus accessibility audits with actual installed packages.
3. Driver-specific optional bridges for Motion, GSAP and React Spring, each tested against exact package versions.
4. Browser benchmarks with reproducible hardware, browser and workload metadata.
5. More guided, copyable documentation examples and an animation inspector after browser test infrastructure is available.
6. Clear release instructions and an owner-reviewed npm release after account and package-name checks.

A planned integration is not complete until it has a public export, implementation, declarations, tests, documentation and package-resolution verification.
