# External integration status in 0.1.0

Velocex 0.1.0 includes capability-aware namespace bridges for React, React DOM and React Aria, plus a native Web Animations driver and a generic external `MotionDriver` contract.

| Ecosystem | Included now | Not claimed |
|---|---|---|
| React | Namespace API detection, direct reference access, signal subscription bridge, optional React hooks | Universal availability of experimental/version-specific React APIs; certified React version matrix |
| React DOM | Separate `dom`, `client`, `server` and `static` namespaces; resize/lifecycle observation and animation-target binding | A replacement renderer, portal-aware renderer internals, all historical APIs on all versions |
| React Aria | Component/hook/package namespace bridges and capability discovery | Reimplementation of keyboard, focus, screen-reader or component semantics |
| Native WAAPI | Native driver and reduced-motion handling | Cross-browser certification in this Node-only test environment |
| Motion / Framer Motion | Generic external driver contract | A dedicated tested driver in this release |
| GSAP | Generic external driver contract | A dedicated tested driver in this release |
| React Spring | Generic external driver contract | A dedicated tested driver in this release |

The bridges preserve external package references. Capability detection describes the namespace supplied by the consumer; it does not independently certify the behaviour of that package version. Add driver-specific integrations only with exact-version tests and lifecycle/error mapping.
