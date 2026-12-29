# Accessibility behaviour

Velocex helps coordinate visual motion and interaction without replacing semantic component libraries.

## Reduced motion

Use `reducedMotion()` / `prefersReducedMotion()` from `velocex/interaction` or the motion controller's policy. When motion is reduced, preserve the state transition and suppress nonessential movement. Do not make a state understandable only through animation.

## Keyboard and focus

`RovingFocusManager` provides an explicit focus index over focusable descendants. It supports horizontal/vertical/both orientations, looping, Home/End and arrow navigation. The consuming component still sets correct roles, labels and selection semantics.

`installFocusVisible()` manages a small CSS class based on keyboard versus pointer interaction. `focusFirst()` and `focusLast()` are convenience helpers.

## Announcements

`announce()` creates a visually hidden live region and returns a cleanup callback. Do not announce every animation frame; reserve announcements for meaningful state changes.

## Gestures

Pointer helpers (`bindPress`, `bindDrag`, `bindSwipe`, `bindHover`) attach listeners and return disposable bindings. Keyboard activation and pointer activation should both be supported for controls; gesture helpers do not automatically create semantic buttons.

## Integration guidance

Prefer React Aria or another tested accessibility library for complex widgets. Use Velocex to coordinate motion and custom behaviour around the library's original accessibility logic.
