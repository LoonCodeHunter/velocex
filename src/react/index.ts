import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { signal, computed, store, constrain, type ReadonlySignal, type Signal, type Store } from '../core/index.js';
import { MotionAdapter, type MotionController } from '../motion/adapter.js';
import { V, type Variation, type VariationMap } from '../motion/variation.js';
import { MotionSequence } from '../motion/sequence.js';
import { MotionTimeline } from '../motion/timeline.js';
import { velocityTracker } from '../physics/velocity-tracker.js';
import { spring, type SpringConfig } from '../physics/spring.js';
import { reducedMotion } from '../interaction/accessibility.js';
import type { MotionConfig, MotionHandle, MotionState, MotionTarget } from '../motion/types.js';
import type { BindingDescriptor } from '../adapters/binding.js';

export interface ReactMotionControls<T extends Element = HTMLElement> { readonly ref: RefObject<T>; animate(state: MotionState, overrides?: MotionConfig): MotionHandle | undefined; cancel(): void; readonly isAnimating: boolean; readonly controller: MotionController; }
function controllerKey(config: MotionConfig): string { return JSON.stringify([config.driver, config.engine, config.duration, config.delay, config.easing, config.reducedMotion, config.respectReducedMotion, config.adaptive]); }
export function useVelocexMotion<T extends Element = HTMLDivElement>(config: MotionConfig = {}): ReactMotionControls<T> {
  const key = controllerKey(config);
  const controller = useMemo(() => MotionAdapter(config), [key]);
  const ref = useRef<T>(null);
  const active = useRef<MotionHandle | null>(null);
  const mounted = useRef(true);
  const [isAnimating, setIsAnimating] = useState(false);
  const cancel = useCallback(() => { active.current?.cancel(); active.current = null; if (mounted.current) setIsAnimating(false); }, []);
  const animate = useCallback((state: MotionState, overrides: MotionConfig = {}) => {
    const target = ref.current as MotionTarget | null;
    if (!target) return undefined;
    active.current?.cancel();
    const handle = controller.animate(target, state, overrides);
    active.current = handle; setIsAnimating(true);
    handle.finished.then(() => { if (active.current === handle) { active.current = null; if (mounted.current) setIsAnimating(false); } }, () => { if (active.current === handle) { active.current = null; if (mounted.current) setIsAnimating(false); } });
    return handle;
  }, [controller]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; active.current?.cancel(); active.current = null; controller.cancel(); }; }, [controller]);
  return { ref, animate, cancel, isAnimating, controller };
}

export interface ReactSequenceControls { readonly sequence: MotionSequence; readonly isPlaying: boolean; play(): Promise<void>; pause(): void; resume(): void; cancel(): void; restart(): Promise<void>; }
export function useVelocexSequence(controller?: MotionController): ReactSequenceControls {
  const motion = useMemo(() => controller ?? MotionAdapter(), [controller]);
  const sequenceRef = useRef<MotionSequence | null>(null);
  if (!sequenceRef.current) sequenceRef.current = motion.sequence();
  const sequence = sequenceRef.current;
  const [isPlaying, setIsPlaying] = useState(false);
  const play = useCallback(async () => { setIsPlaying(true); try { await sequence.play(); } finally { setIsPlaying(false); } }, [sequence]);
  const restart = useCallback(async () => { setIsPlaying(true); try { await sequence.restart(); } finally { setIsPlaying(false); } }, [sequence]);
  const pause = useCallback(() => sequence.pause(), [sequence]);
  const resume = useCallback(() => sequence.resume(), [sequence]);
  const cancel = useCallback(() => { sequence.cancel(); setIsPlaying(false); }, [sequence]);
  useEffect(() => () => sequence.cancel('React component unmounted'), [sequence]);
  return { sequence, isPlaying, play, pause, resume, cancel, restart };
}
export function useVelocexVariation<T extends Record<string, MotionState>>(states: T): Variation<T> & Readonly<T> { return useMemo(() => V(states), [states]); }
export function useVelo<T>(source: ReadonlySignal<T>): T { return useSyncExternalStore(callback => source.subscribe(() => callback()), () => source.value, () => source.value); }
export function useVeloState<T>(initial: T): Signal<T> { const ref = useRef<Signal<T> | null>(null); if (!ref.current) ref.current = signal(initial); useEffect(() => () => ref.current?.dispose(), []); return ref.current; }
export function useVeloComputed<T>(getter: () => T, dependencies: readonly ReadonlySignal<unknown>[]): T { const source = useMemo(() => computed(getter, dependencies), [getter, ...dependencies]); const value = useVelo(source); useEffect(() => () => source.dispose(), [source]); return value; }
export function useVeloStore<T extends object>(initial: T): Store<T> { const state = useMemo(() => store(initial), []); useEffect(() => () => state.dispose(), [state]); return state; }
export function useMotionAdapter(config: MotionConfig = {}): MotionController { const key = controllerKey(config); const controller = useMemo(() => MotionAdapter(config), [key]); useEffect(() => () => controller.cancel(), [controller]); return controller; }
export function useAdapterBinding<T extends Function, A extends readonly unknown[], R>(binding: BindingDescriptor<T>, ...args: A): R { if (!binding || typeof binding.original !== 'function') throw new TypeError('useAdapterBinding requires a binding descriptor'); return (binding.original as unknown as (...values: A) => R)(...args); }
export function useAdapter<T>(factory: () => T, dependencies: readonly unknown[] = []): T { return useMemo(factory, dependencies); }
export function useVelocity(): { readonly value: number; readonly acceleration: number; update(position: number, deltaMs: number): number; reset(position?: number): void } { const tracker = useMemo(() => velocityTracker(), []); const [, refresh] = useState(0); return { get value() { return tracker.value; }, get acceleration() { return tracker.acceleration; }, update(position, deltaMs) { const value = tracker.update(position, deltaMs); refresh(x => x + 1); return value; }, reset(position) { tracker.reset(position); refresh(x => x + 1); } }; }
export function useSpring(target: number, config: SpringConfig = {}): number {
  const controller = useMemo(() => spring(config), [config.stiffness, config.damping, config.mass, config.precision]);
  const [value, setValue] = useState(controller.state.position);
  useEffect(() => { controller.setTarget(target); let frame = 0; let last = 0; let active = true; const tick = (time: number) => { if (!active) return; const dt = last === 0 ? 0 : Math.min(0.05, (time - last) / 1000); last = time; const state = controller.step(dt); setValue(state.position); if (!state.done) frame = requestAnimationFrame(tick); }; frame = requestAnimationFrame(tick); return () => { active = false; cancelAnimationFrame(frame); }; }, [controller, target]);
  return value;
}
export function useTimeline(controller: MotionController): MotionTimeline { return useMemo(() => controller.timeline(), [controller]); }
export function useReducedMotion(): boolean {
  return useSyncExternalStore(callback => reducedMotion().subscribe(callback), () => reducedMotion().matches, () => false);
}
export function useFocus<T extends HTMLElement = HTMLElement>(): { readonly ref: RefObject<T>; readonly focused: boolean; readonly onFocus: () => void; readonly onBlur: () => void } { const ref = useRef<T>(null); const [focused, setFocused] = useState(false); return { ref, focused, onFocus: () => setFocused(true), onBlur: () => setFocused(false) }; }
export function usePress(): { readonly pressed: boolean; readonly pressProps: { onPointerDown: () => void; onPointerUp: () => void; onPointerCancel: () => void; onKeyDown: (event: { key: string; repeat?: boolean; preventDefault(): void }) => void; onKeyUp: (event: { key: string; preventDefault(): void }) => void } } { const [pressed, setPressed] = useState(false); return { pressed, pressProps: { onPointerDown: () => setPressed(true), onPointerUp: () => setPressed(false), onPointerCancel: () => setPressed(false), onKeyDown: event => { if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); setPressed(true); } }, onKeyUp: event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setPressed(false); } } } }; }
export function useHover(): { readonly hovered: boolean; readonly hoverProps: { onPointerEnter: () => void; onPointerLeave: () => void } } { const [hovered, setHovered] = useState(false); return { hovered, hoverProps: { onPointerEnter: () => setHovered(true), onPointerLeave: () => setHovered(false) } }; }
export function useDrag(): { readonly dragging: boolean; readonly dragProps: { onPointerDown: (event: { clientX: number; clientY: number }) => void; onPointerMove: (event: { clientX: number; clientY: number }) => void; onPointerUp: () => void }; readonly delta: { readonly x: number; readonly y: number } } { const origin = useRef<{ x: number; y: number } | null>(null); const [dragging, setDragging] = useState(false); const [delta, setDelta] = useState({ x: 0, y: 0 }); return { dragging, delta, dragProps: { onPointerDown: event => { origin.current = { x: event.clientX, y: event.clientY }; setDragging(true); }, onPointerMove: event => { if (origin.current) setDelta({ x: event.clientX - origin.current.x, y: event.clientY - origin.current.y }); }, onPointerUp: () => { origin.current = null; setDragging(false); } } }; }
export function useTable<T extends Record<string, unknown>>(rows: readonly T[]) { return useMemo(() => Object.freeze(rows.map(row => Object.freeze({ ...row }))), [rows]); }
export function useConstraint(source: ReadonlySignal<number>, range: { readonly min: number; readonly max: number }): number { const constrained = useMemo(() => constrain(source, range), [source, range.min, range.max]); const value = useVelo(constrained); useEffect(() => () => constrained.dispose(), [constrained]); return value; }

export interface VelocexContextValue { readonly version: string; readonly motion?: MotionController; }
export const VelocexContext = createContext<VelocexContextValue>({ version: '0.1.0' });
export function VelocexProvider(props: { readonly children?: ReactNode; readonly motion?: MotionController; readonly version?: string }): unknown { const value = useMemo(() => Object.freeze({ version: props.version ?? '0.1.0', ...(props.motion ? { motion: props.motion } : {}) }), [props.version, props.motion]); return createElement(VelocexContext.Provider, { value }, props.children); }
export function useVelocex(): VelocexContextValue { return useContext(VelocexContext); }
export const useVeloStateSignal = useVeloState;
export { createReactBridge, REACT_CAPABILITY_EXPORTS } from './bridge.js';
export type { ReactBridge } from './bridge.js';
