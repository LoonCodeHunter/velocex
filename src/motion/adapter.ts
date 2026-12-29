import { bind as bindFunction, type BindingDescriptor, type BindingOptions } from '../adapters/binding.js';
import { V, type Variation, type VariationMap } from './variation.js';
import { NativeDriver } from './native-driver.js';
import { MotionSequence } from './sequence.js';
import { MotionTimeline } from './timeline.js';
import type { MotionConfig, MotionDriver, MotionHandle, MotionState, MotionTarget, ReducedMotionPolicy, ResolvedMotionConfig } from './types.js';
import { spring as createSpring, type SpringConfig, type SpringController } from '../physics/spring.js';
import { velocityTracker, type VelocityTracker, type VelocityTrackerOptions } from '../physics/velocity-tracker.js';
import { keyframes, type MotionKeyframe } from './keyframes.js';
import { validateMotionState } from './validate.js';

const DRIVER_REFERENCES = new WeakMap<MotionDriver, number>();
function retainDriver(driver: MotionDriver): void { DRIVER_REFERENCES.set(driver, (DRIVER_REFERENCES.get(driver) ?? 0) + 1); }
function releaseDriver(driver: MotionDriver): void { const count = DRIVER_REFERENCES.get(driver) ?? 1; if (count <= 1) { DRIVER_REFERENCES.delete(driver); driver.dispose?.(); } else DRIVER_REFERENCES.set(driver, count - 1); }

const DEFAULT_CONFIG: ResolvedMotionConfig = Object.freeze({ driver: 'native', duration: 300, delay: 0, easing: 'ease-out', reducedMotion: 'respect', adaptive: false });
export interface MotionHookBinding<TFunction extends Function = Function> extends BindingDescriptor<TFunction> { readonly kind: 'hook' | 'function' | string; }
export interface MotionController {
  readonly config: ResolvedMotionConfig;
  readonly driver: MotionDriver;
  readonly disposed: boolean;
  V<const T extends Record<string, MotionState>>(states: T): Variation<T> & Readonly<T>;
  animate(target: MotionTarget, state: MotionState, overrides?: MotionConfig): MotionHandle;
  animateKeyframes(target: MotionTarget, frames: readonly MotionKeyframe[], overrides?: MotionConfig): MotionHandle;
  sequence(): MotionSequence;
  timeline(): MotionTimeline;
  spring(config?: SpringConfig): SpringController;
  velocity(options?: VelocityTrackerOptions): VelocityTracker;
  bind<TFunction extends Function>(fn: TFunction, options?: BindingOptions): BindingDescriptor<TFunction>;
  adapt<TFunction extends Function>(fn: TFunction, options?: BindingOptions): BindingDescriptor<TFunction>;
  with(overrides?: MotionConfig): MotionController;
  configure(overrides: MotionConfig): MotionController;
  connect(driver: MotionDriver): MotionController;
  register(name: string, driver: MotionDriver): MotionController;
  useDriver(name: string): MotionController;
  cancel(): void;
  dispose(): void;
}
export interface MotionDriverBinding {
  readonly name: string;
  animate(target: MotionTarget, state: MotionState, config: ResolvedMotionConfig): MotionHandle;
  animateKeyframes?(target: MotionTarget, frames: readonly MotionKeyframe[], config: ResolvedMotionConfig): MotionHandle;
}

function resolveConfig(options: MotionConfig): ResolvedMotionConfig {
  const driverName = options.driver ?? options.engine ?? DEFAULT_CONFIG.driver;
  const reducedMotion: ReducedMotionPolicy = options.respectReducedMotion === false ? 'never' : options.reducedMotion ?? DEFAULT_CONFIG.reducedMotion;
  const config: ResolvedMotionConfig = { driver: driverName, duration: options.duration ?? DEFAULT_CONFIG.duration, delay: options.delay ?? DEFAULT_CONFIG.delay, easing: options.easing ?? DEFAULT_CONFIG.easing, reducedMotion, adaptive: options.adaptive ?? DEFAULT_CONFIG.adaptive };
  if (typeof config.driver !== 'string' || !config.driver.trim()) throw new TypeError('Motion driver name must be a non-empty string');
  if (!Number.isFinite(config.duration) || config.duration < 0) throw new RangeError('Motion duration must be finite and non-negative');
  if (!Number.isFinite(config.delay) || config.delay < 0) throw new RangeError('Motion delay must be finite and non-negative');
  if (typeof config.easing !== 'string' || !config.easing.trim()) throw new TypeError('Motion easing must be a non-empty string');
  if (!['respect', 'always', 'never'].includes(config.reducedMotion)) throw new TypeError('reducedMotion must be "respect", "always" or "never"');
  if (typeof config.adaptive !== 'boolean') throw new TypeError('adaptive must be a boolean');
  return Object.freeze(config);
}
function prefersReducedMotion(): boolean { return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
function resolveTarget(target: MotionTarget): object {
  if (typeof target === 'string') {
    if (typeof document === 'undefined') throw new Error('Selector motion targets require a browser document');
    const element = document.querySelector(target);
    if (!element) throw new Error(`Motion target was not found: ${target}`);
    return element;
  }
  if (!target || typeof target !== 'object') throw new TypeError('Motion target must be an object or selector string');
  return target;
}
function applyMotionPolicy(config: ResolvedMotionConfig): ResolvedMotionConfig {
  const reduce = config.reducedMotion === 'always' || (config.reducedMotion === 'respect' && prefersReducedMotion());
  const connection = typeof navigator !== 'undefined' ? (navigator as Navigator & { connection?: { saveData?: boolean } }).connection : undefined;
  const adaptiveReduction = config.adaptive && ((typeof document !== 'undefined' && document.visibilityState === 'hidden') || connection?.saveData === true);
  return reduce || adaptiveReduction ? Object.freeze({ ...config, duration: 0, delay: 0 }) : config;
}
function createDriverBinding(binding: MotionDriverBinding): MotionDriver {
  if (!binding || typeof binding.name !== 'string' || !binding.name.trim() || typeof binding.animate !== 'function') throw new TypeError('Driver binding requires a name and animate function');
  const animateKeyframes = binding.animateKeyframes;
  if (animateKeyframes !== undefined && typeof animateKeyframes !== 'function') throw new TypeError('Driver keyframe binding must be a function');
  return Object.freeze({
    name: binding.name,
    animate: (target: MotionTarget, state: MotionState, config: ResolvedMotionConfig) => binding.animate(target, state, config),
    ...(animateKeyframes === undefined ? {} : {
      animateKeyframes: (target: MotionTarget, frames: readonly MotionKeyframe[], config: ResolvedMotionConfig) =>
        animateKeyframes(target, frames, config)
    })
  });
}
export function MotionAdapter<TFunction extends Function>(fn: TFunction): MotionHookBinding<TFunction>;
export function MotionAdapter(options?: MotionConfig, driver?: MotionDriver, registry?: Map<string, MotionDriver>): MotionController;
export function MotionAdapter(input: MotionConfig | Function = {}, suppliedDriver?: MotionDriver, sharedRegistry?: Map<string, MotionDriver>): MotionController | MotionHookBinding<Function> {
  if (typeof input === 'function') { const kind = /^use[A-Z0-9]/.test(input.name) ? 'hook' : 'function'; return bindFunction(input, { kind }) as MotionHookBinding<Function>; }
  if (input === null || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('MotionAdapter expects an options object or a function descriptor');
  const config = resolveConfig(input);
  const registry = sharedRegistry ?? new Map<string, MotionDriver>();
  if (suppliedDriver) registry.set(suppliedDriver.name, suppliedDriver);
  const driver: MotionDriver | undefined = suppliedDriver ?? registry.get(config.driver) ?? (config.driver === 'native' ? new NativeDriver() : undefined);
  if (!driver) throw new Error(`No driver registered for "${config.driver}". Supply a MotionDriver instance.`);
  if (typeof driver.animate !== 'function' || typeof driver.name !== 'string' || !driver.name.trim()) throw new TypeError('MotionDriver must expose a name and animate() method');
  if (driver.name !== config.driver) throw new Error(`Driver mismatch: configuration requested "${config.driver}" but received "${driver.name}"`);
  retainDriver(driver);
  const active = new Set<MotionHandle>();
  const activeSequences = new Set<MotionSequence>();
  const activeTimelines = new Set<MotionTimeline>();
  class ManagedSequence extends MotionSequence {
    override play(): Promise<void> {
      activeSequences.add(this);
      const playback = super.play();
      playback.finally(() => activeSequences.delete(this)).catch(() => undefined);
      return playback;
    }
  }
  class ManagedTimeline extends MotionTimeline {
    override play(): Promise<void> {
      const alreadyPlaying = this.isPlaying;
      const playback = super.play();
      if (!alreadyPlaying) {
        activeTimelines.add(this);
        playback.finally(() => activeTimelines.delete(this)).catch(() => undefined);
      }
      return playback;
    }
  }
  let disposed = false;
  const assertActive = () => { if (disposed) throw new Error('Motion controller has been disposed'); };
  const controller: MotionController = {
    config, driver,
    get disposed() { return disposed; },
    V,
    animate(target, state, overrides = {}) {
      assertActive(); const resolvedTarget = resolveTarget(target);
      const safeState = validateMotionState(state); const requested = resolveConfig({ ...config, ...overrides });
      if (requested.driver !== driver.name) throw new Error(`Cannot change drivers inside animate(); create a controller for "${requested.driver}" instead`);
      const handle = driver.animate(resolvedTarget, safeState, applyMotionPolicy(requested)); active.add(handle);
      handle.finished.finally(() => active.delete(handle)).catch(() => undefined);
      return handle;
    },
    animateKeyframes(target, inputFrames, overrides = {}) {
      assertActive();
      const resolvedTarget = resolveTarget(target);
      const safeFrames = keyframes(...inputFrames);
      const requested = resolveConfig({ ...config, ...overrides });
      if (requested.driver !== driver.name) throw new Error(`Cannot change drivers inside animateKeyframes(); create a controller for "${requested.driver}" instead`);
      if (!driver.animateKeyframes) throw new Error(`Motion driver "${driver.name}" does not support keyframe animations`);
      const handle = driver.animateKeyframes(resolvedTarget, safeFrames, applyMotionPolicy(requested));
      active.add(handle);
      handle.finished.finally(() => active.delete(handle)).catch(() => undefined);
      return handle;
    },
    sequence() {
      assertActive();
      return new ManagedSequence(async (target, state, signal) => {
        const handle = controller.animate(target, state);
        const onAbort = () => handle.cancel(); signal.addEventListener('abort', onAbort, { once: true });
        if (signal.aborted) onAbort();
        try { await handle.finished; } finally { signal.removeEventListener('abort', onAbort); }
      });
    },
    timeline() { assertActive(); return new ManagedTimeline({
      animate: (target, state, overrides) => controller.animate(target, state, overrides),
      animateKeyframes: (target, frames, overrides) => controller.animateKeyframes(target, frames, overrides)
    }); },
    spring: (springConfig = {}) => createSpring(springConfig),
    velocity: (options = {}) => velocityTracker(options),
    bind: (fn, options = {}) => bindFunction(fn, options), adapt: (fn, options = {}) => bindFunction(fn, options),
    with: (overrides = {}) => { assertActive(); const nextConfig = { ...config, ...overrides }; const nextDriver = registry.get(nextConfig.driver ?? config.driver); if (!nextDriver && nextConfig.driver !== driver.name) throw new Error(`No driver registered for "${nextConfig.driver}"`); return MotionAdapter(nextConfig, nextDriver ?? driver, registry); },
    configure: (overrides) => { assertActive(); const nextConfig = { ...config, ...overrides }; const nextDriver = registry.get(nextConfig.driver ?? config.driver); if (!nextDriver && nextConfig.driver !== driver.name) throw new Error(`No driver registered for "${nextConfig.driver}"`); return MotionAdapter(nextConfig, nextDriver ?? driver, registry); },
    connect: (nextDriver) => { assertActive(); return MotionAdapter({ ...config, driver: nextDriver.name }, nextDriver, registry); },
    register(name, nextDriver) { assertActive(); if (typeof name !== 'string' || !name.trim()) throw new TypeError('Driver registration name must be non-empty'); if (!nextDriver || typeof nextDriver.animate !== 'function' || nextDriver.name !== name) throw new TypeError('Registered driver name must match its MotionDriver.name'); if (registry.has(name)) throw new Error(`Motion driver already registered: ${name}`); registry.set(name, nextDriver); return controller; },
    useDriver(name) { assertActive(); const nextDriver = registry.get(name); if (!nextDriver) throw new Error(`No motion driver registered as "${name}"`); return MotionAdapter({ ...config, driver: name }, nextDriver, registry); },
    cancel() { for (const sequence of [...activeSequences]) sequence.cancel('Motion controller cancelled'); activeSequences.clear(); for (const timeline of [...activeTimelines]) timeline.cancel('Motion controller cancelled'); for (const handle of [...active]) handle.cancel(); active.clear(); },
    dispose() { if (disposed) return; disposed = true; for (const sequence of [...activeSequences]) sequence.cancel('Motion controller disposed'); activeSequences.clear(); for (const timeline of [...activeTimelines]) timeline.cancel('Motion controller disposed'); for (const handle of [...active]) handle.cancel(); active.clear(); releaseDriver(driver); }
  };
  return Object.freeze(controller);
}
export namespace MotionAdapter {
  export function bind<TFunction extends Function>(fn: TFunction, options: BindingOptions = {}): BindingDescriptor<TFunction> { return bindFunction(fn, options); }
  export function bindDriver(binding: MotionDriverBinding): MotionDriver { return createDriverBinding(binding); }
  export function createDriver(binding: MotionDriverBinding): MotionDriver { return createDriverBinding(binding); }
}
export function animate(target: MotionTarget, state: MotionState, config: MotionConfig = {}): MotionHandle { const controller = MotionAdapter(config); try { const handle = controller.animate(target, state); handle.finished.finally(() => controller.dispose()).catch(() => undefined); return handle; } catch (error) { controller.dispose(); throw error; } }
export const animation = animate;
export const createAnimation = animate;
