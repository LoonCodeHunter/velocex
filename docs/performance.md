# Performance tools

- `createFrameScheduler()` batches callbacks into frame-sized flushes and supports cancellation/disposal. When `requestAnimationFrame` is unavailable it falls back to a bounded timer cadence.
- `lruCache(limit)` implements a size-bounded least-recently-used cache.
- `memoize(fn, keyOf, limit)` provides explicit cache keys and bounded retention; callers remain responsible for choosing a stable key.
- `measure()` and `measureAsync()` return value + duration metadata.
- `createProfiler()` accumulates bounded per-name samples and reports count, average, minimum and maximum.

Do not use these helpers as a substitute for browser performance tools. Profile the application in its actual rendering environment and verify frame budgets under realistic load.
