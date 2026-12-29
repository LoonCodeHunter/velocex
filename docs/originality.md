# Originality and third-party boundaries

Velocex is an independent npm package. Its goal is to improve coordination and interoperability between application primitives and existing libraries.

- Do not copy implementation code from React, React DOM, React Aria, Motion, Framer Motion, GSAP or other packages.
- Do not mirror third-party APIs under new names without adding genuine Velocex value.
- Keep React-specific hooks in `velocex/react`; keep the core framework-neutral.
- Treat third-party functions passed to an adapter as externally owned. A binding descriptor does not execute them.
- Do not claim to implement React Aria semantics, external animation interpolation, renderer behaviour or UI components unless Velocex owns and tests that implementation.
- Respect the licences and package ownership of dependencies selected by the consuming application.
- Keep peer integrations optional and independently importable.

Priority: originality, usefulness, interoperability, quality, then quantity.
