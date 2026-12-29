export interface ReducedMotionPreference { readonly matches: boolean; subscribe(listener: (matches: boolean) => void): () => void; }
export function reducedMotion(): ReducedMotionPreference {
  const media = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : undefined;
  return { get matches() { return media?.matches ?? false; }, subscribe(listener) { if (!media) return () => {}; const handler = (event: MediaQueryListEvent) => listener(event.matches); media.addEventListener?.('change', handler); return () => media.removeEventListener?.('change', handler); } };
}
export function prefersReducedMotion(): boolean { return reducedMotion().matches; }
export function announce(message: string, options: { readonly politeness?: 'polite' | 'assertive'; readonly root?: HTMLElement } = {}): () => void {
  if (typeof document === 'undefined') return () => {};
  const node = document.createElement('div'); node.setAttribute('role', 'status'); node.setAttribute('aria-live', options.politeness ?? 'polite'); node.setAttribute('aria-atomic', 'true'); node.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0'; node.textContent = message; (options.root ?? document.body).append(node); return () => node.remove();
}
export function isFocusVisible(element: HTMLElement): boolean { return element.matches(':focus-visible'); }
export function setInert(element: HTMLElement, inert: boolean): void { (element as HTMLElement & { inert: boolean }).inert = inert; }
