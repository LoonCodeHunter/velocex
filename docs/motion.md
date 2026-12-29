# Motion engine

## MotionAdapter

`MotionAdapter(options?, driver?)` returns an immutable controller. Options include a driver/engine name, duration, delay, easing, reduced-motion policy and adaptive behaviour. The default driver is `native`, which delegates to the Web Animations API.

The controller exposes:

- `animate(target, state, overrides?)` — starts an animation on an element/object that implements `animate()`. In a browser, a CSS selector string is resolved through `document.querySelector()`.
- `animateKeyframes(target, frames, overrides?)` — runs validated, ordered keyframes with the native Web Animations driver. Drivers that do not implement keyframe support reject this operation explicitly.
- `V(states)` — creates a frozen variation map.
- `sequence()` — creates a sequence with a driver-backed `.animate(target, state)` step.
- `timeline()` — creates a scheduled collection of state or keyframe animations with concurrently coordinated handles.
- `spring()` and `velocity()` — convenience factories for independent physics helpers.
- `bind()` / `adapt()` — produce metadata descriptors for supplied functions.
- `with()` / `configure()` — create a new controller with inherited driver settings.
- `connect()` — creates a controller with another driver.
- `register(name, driver)` / `useDriver(name)` — register a conforming external driver and create a controller that uses it. Driver names must match the registered driver contract; Velocex does not infer an adapter from an arbitrary package namespace.
- `cancel()` / `dispose()` — cancel active handles and controller-managed sequences, then release owned driver resources.

## MotionHandle

The native handle exposes `finished`, `play`, `pause`, `cancel`, `finish`, `reverse`, `seek` and `currentTime`. `finished` follows Web Animations API cancellation behaviour and rejects when the native animation is cancelled. Consumers should handle that rejection where cancellation is expected.

## Reduced motion and adaptive mode

`reducedMotion: 'respect'` checks the operating-system/browser `prefers-reduced-motion` media query at animation time. `'always'` suppresses duration and delay. `'never'` opts out. `respectReducedMotion: false` is a compatibility shorthand for `'never'`.

`adaptive: true` additionally suppresses nonessential animation while the document is hidden or the browser connection reports `saveData`. State changes still execute through the selected driver with zero duration; callers should not encode essential information only in movement.

## Easing and keyframes

The built-in easing set includes linear, quadratic/cubic in/out, back, elastic and bounce functions. Easing functions reject non-finite progress and results while allowing finite overshoot. `cubicBezier()` creates a custom curve using bounded Newton iterations. `keyframes()` validates every frame state, ordered offsets in the [0,1] interval, and optional per-frame easing strings. Pass its result to `animateKeyframes()` or `timeline().addKeyframes()` to execute the frames through a supporting driver.

## Sequences

Sequences orchestrate serial tasks, waits, parallel branches, conditionals and driver-backed animations. Cancellation uses `AbortController`; custom tasks receive the signal and should observe it. Parallel failures abort sibling tasks and propagate the originating error.

`pause()` prevents the next sequence step and makes waits pause-aware. An already-running custom task is only paused if its own implementation supports pausing; abort cancellation remains available. `reverse()` reverses step order, not arbitrary task semantics. `seek(progress)` starts from a step boundary rather than seeking inside a native animation.

## Timelines

Timelines schedule independent animations at absolute millisecond offsets. Use `add()` for a final state or `addKeyframes()` for an ordered animation. They keep handles, propagate cancellation, and support pause/resume/finish/restart; the schedule clock excludes time spent paused. A timeline cannot be structurally edited while playing. Custom runners need an `animateKeyframes()` method to execute keyframe items.

Run `node examples/vanilla/keyframes.mjs` from the package checkout after `npm run build` to inspect a complete keyframe timeline request.
