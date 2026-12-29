# React integration

`velocex/react` is a separately imported integration and requires React 18+. The core/root package does not import React.

## Hooks

- `useVelocexMotion(config)` returns an element ref, `animate`, `cancel`, `isAnimating` and its controller.
- `useVelocexSequence(controller?)` returns a sequence and playback controls.
- `useVelocexVariation(states)` memoizes an immutable variation map.
- `useVelo(source)` subscribes to a Velocex signal with `useSyncExternalStore`.
- `useVeloState(initial)` owns and disposes a signal for the component lifecycle.
- `useVeloComputed(getter, dependencies)` derives and disposes a computed signal.
- `useVeloStore(initial)` creates a component-owned store.
- `useReducedMotion()` subscribes to the platform preference.
- `useSpring(target, config)` updates a spring value on animation frames.
- `usePress`, `useHover`, `useDrag` and `useFocus` expose small interaction state/handlers.

## Lifecycle

Hooks cancel active handles and sequence work during cleanup. Controllers shared by a consumer should remain consumer-owned; do not assume a hook will dispose a controller passed in from outside. React Strict Mode performs additional setup/cleanup cycles in development, so hook-owned cleanup is idempotent.

## TypeScript

The React entry declarations reference React types. Install `@types/react` when using TypeScript projects that do not receive React types from their framework tooling.

## Verification note

This archive type-checks the React adapter source through its local build shim so the rest of the package can build without installing React. A consumer must run integration tests with the exact React and renderer versions installed by their application. No claim of React-version certification is made by the Node-only test suite.

## Namespace bridge

Pass the installed React namespace to `ReactAdapter` to discover APIs actually present in that version. Construction does not execute any hook.

```ts
import * as React from 'react';
import vc from 'velocex';

const react = vc.ReactAdapter(React);
react.supports('hooks');
react.supports('context');
react.has('useOptimistic'); // version-specific
```

The bridge preserves original React function references. It does not polyfill missing APIs or replace React's scheduler. The React peer is optional and is not imported by the Velocex root entry point.
