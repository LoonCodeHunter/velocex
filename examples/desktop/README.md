# Desktop runtimes

The core maths, signals, stores, physics, sequences and diagnostics do not need a browser DOM. They can run in Node.js-based desktop shells. Native element animation (`NativeDriver`) requires a DOM element exposing the Web Animations API; use a custom `MotionDriver` for canvas, native views or another rendering environment.
