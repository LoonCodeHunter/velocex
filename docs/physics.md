# Physics and numerical systems

## Vector representation

`vec.nd(dimensions, fill)` creates an immutable vector facade backed by private `Float64Array` data. Public `values` returns a copy. Arithmetic returns a new vector and rejects incompatible dimensions. One million dimensions is the hard allocation limit, not a recommended per-frame size.

## Integration

`integrate(position, velocity, acceleration, dt)` uses semi-implicit Euler integration:

- `v(next) = v(now) + a * dt`
- `p(next) = p(now) + v(next) * dt`

`dt` is seconds and must be finite and non-negative. Semi-implicit Euler is a practical low-cost choice for UI motion; it is not a high-order scientific integrator.

## Spring

`spring({ stiffness, damping, mass, precision })` creates a scalar damped spring. `setTarget()` changes the destination and `step(dt)` advances it. The stepper chooses substeps from the spring's response rate, retaining a 120 Hz minimum resolution while avoiding unstable large steps for stiff or strongly damped settings. A step that would require more than 10,000 substeps or produce a non-finite state throws instead of corrupting the spring. It snaps when both position and velocity errors fall within precision.

## Velocity tracker

`velocityTracker({ smoothing, maxSamples })` estimates velocity from position samples and elapsed milliseconds. `smoothing` controls the exponential moving average; use consistent sampling intervals for comparable estimates. It keeps a bounded sample history.

## Bodies and simulation

`createBody()` combines position, velocity, acceleration, mass and damping. `applyForce()` adds force divided by mass to acceleration. `createSimulation()` coordinates bodies using a caller-provided time step. The solver is intentionally small and transparent, suited to interactive UI physics.

## Units

Physics helpers use SI-like conventions: positions in application units, time in seconds, mass in application mass units, force as mass × acceleration. The library cannot infer the unit system of an application; keep units consistent within each simulation.
