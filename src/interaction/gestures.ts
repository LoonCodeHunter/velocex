export interface GestureBinding { dispose(): void; }
export interface PressOptions { readonly disabled?: boolean; readonly onPress: (event: PointerEvent | KeyboardEvent) => void; readonly onPressStart?: (event: Event) => void; readonly onPressEnd?: (event: Event) => void; }
export interface DragPoint { readonly x: number; readonly y: number; readonly dx: number; readonly dy: number; }
export interface DragOptions { readonly threshold?: number; readonly onStart?: (point: DragPoint, event: PointerEvent) => void; readonly onMove?: (point: DragPoint, event: PointerEvent) => void; readonly onEnd?: (point: DragPoint, event: PointerEvent) => void; }
function disposable(cleanup: () => void): GestureBinding { let active = true; return { dispose() { if (!active) return; active = false; cleanup(); } }; }
export function bindPress(element: HTMLElement, options: PressOptions): GestureBinding {
  if (!element || typeof options.onPress !== 'function') throw new TypeError('bindPress needs an element and onPress callback');
  if (options.disabled) return disposable(() => {});
  const down = (event: Event) => options.onPressStart?.(event);
  const up = (event: Event) => options.onPressEnd?.(event);
  const pointerUp = (event: PointerEvent) => { if (event.button === 0) options.onPress(event); };
  const keyDown = (event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { if (event.repeat) return; event.preventDefault(); options.onPressStart?.(event); } };
  const keyUp = (event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); options.onPressEnd?.(event); options.onPress(event); } };
  element.addEventListener('pointerdown', down); element.addEventListener('pointerup', pointerUp); element.addEventListener('pointerup', up); element.addEventListener('keydown', keyDown); element.addEventListener('keyup', keyUp);
  return disposable(() => { element.removeEventListener('pointerdown', down); element.removeEventListener('pointerup', pointerUp); element.removeEventListener('pointerup', up); element.removeEventListener('keydown', keyDown); element.removeEventListener('keyup', keyUp); });
}
export function bindHover(element: HTMLElement, onChange: (hovered: boolean, event: PointerEvent) => void): GestureBinding {
  const enter = (event: PointerEvent) => onChange(true, event); const leave = (event: PointerEvent) => onChange(false, event);
  element.addEventListener('pointerenter', enter); element.addEventListener('pointerleave', leave);
  return disposable(() => { element.removeEventListener('pointerenter', enter); element.removeEventListener('pointerleave', leave); });
}
export function bindDrag(element: HTMLElement, options: DragOptions = {}): GestureBinding {
  const threshold = options.threshold ?? 2; if (!Number.isFinite(threshold) || threshold < 0) throw new RangeError('drag threshold must be non-negative');
  let origin: { x: number; y: number; id: number } | undefined; let active = false;
  const point = (event: PointerEvent): DragPoint => ({ x: event.clientX, y: event.clientY, dx: event.clientX - origin!.x, dy: event.clientY - origin!.y });
  const down = (event: PointerEvent) => { if (event.button !== 0) return; origin = { x: event.clientX, y: event.clientY, id: event.pointerId }; active = false; element.setPointerCapture?.(event.pointerId); };
  const move = (event: PointerEvent) => { if (!origin || origin.id !== event.pointerId) return; const current = point(event); if (!active && Math.hypot(current.dx, current.dy) >= threshold) { active = true; options.onStart?.(current, event); } if (active) options.onMove?.(current, event); };
  const up = (event: PointerEvent) => { if (!origin || origin.id !== event.pointerId) return; if (active) options.onEnd?.(point(event), event); origin = undefined; active = false; };
  element.addEventListener('pointerdown', down); element.addEventListener('pointermove', move); element.addEventListener('pointerup', up); element.addEventListener('pointercancel', up);
  return disposable(() => { element.removeEventListener('pointerdown', down); element.removeEventListener('pointermove', move); element.removeEventListener('pointerup', up); element.removeEventListener('pointercancel', up); });
}
export interface SwipeOptions { readonly threshold?: number; readonly onSwipe: (direction: 'left' | 'right' | 'up' | 'down', event: PointerEvent) => void; }
export function bindSwipe(element: HTMLElement, options: SwipeOptions): GestureBinding {
  let start: { x: number; y: number } | undefined; const threshold = options.threshold ?? 40;
  if (!Number.isFinite(threshold) || threshold < 1) throw new RangeError('swipe threshold must be at least 1');
  const down = (event: PointerEvent) => { start = { x: event.clientX, y: event.clientY }; };
  const up = (event: PointerEvent) => { if (!start) return; const dx = event.clientX - start.x; const dy = event.clientY - start.y; start = undefined; if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return; options.onSwipe(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down', event); };
  element.addEventListener('pointerdown', down); element.addEventListener('pointerup', up); element.addEventListener('pointercancel', up);
  return disposable(() => { element.removeEventListener('pointerdown', down); element.removeEventListener('pointerup', up); element.removeEventListener('pointercancel', up); });
}
export const gesture = Object.freeze({ press: bindPress, hover: bindHover, drag: bindDrag, swipe: bindSwipe });
