import { createNamespaceBridge, type NamespaceBridge } from '../adapters/namespace.js';
export interface DOMAdapterInput { readonly dom?: object; readonly client?: object; readonly server?: object; readonly static?: object; }
export interface DOMObservation { readonly element: Element; disconnect(): void; }
export interface DOMBridge {
  readonly id: 'react-dom'; readonly capabilities: readonly string[];
  readonly namespaces: Readonly<{ dom?: NamespaceBridge; client?: NamespaceBridge; server?: NamespaceBridge; static?: NamespaceBridge }>;
  supports(capability: string): boolean;
  observe(element: Element, callback: (entry: ResizeObserverEntry) => void): DOMObservation;
  observeLifecycle(element: Element, callback: (connected: boolean) => void): DOMObservation;
  bindAnimationTarget(element: Element): Readonly<{ current: Element; readonly isConnected: boolean; dispose(): void }>;
  dispose(): void;
}
const CAPABILITIES = {
  portals: ['createPortal'], synchronousFlush: ['flushSync'],
  resourceHints: ['preload','preloadModule','preinit','preinitModule','prefetchDNS','preconnect'],
  clientRendering: ['createRoot','hydrateRoot'], serverStreaming: ['renderToPipeableStream','renderToReadableStream'],
  serverRendering: ['renderToStaticMarkup','renderToString'],
  staticRendering: ['prerender','prerenderToNodeStream','resume','resumeAndPrerender'],
  legacyRendering: ['render','hydrate','unmountComponentAtNode','findDOMNode']
} as const;
/** Coordinates installed React DOM entry points; rendering remains owned by React DOM. */
export function DOMAdapter(input: DOMAdapterInput = {}): DOMBridge {
  if (!input || typeof input !== 'object') throw new TypeError('DOMAdapter expects a namespace configuration object');
  const namespaces = Object.freeze({
    ...(input.dom ? { dom: createNamespaceBridge('react-dom', input.dom, CAPABILITIES) } : {}),
    ...(input.client ? { client: createNamespaceBridge('react-dom/client', input.client, CAPABILITIES) } : {}),
    ...(input.server ? { server: createNamespaceBridge('react-dom/server', input.server, CAPABILITIES) } : {}),
    ...(input.static ? { static: createNamespaceBridge('react-dom/static', input.static, CAPABILITIES) } : {})
  });
  const caps = new Set<string>();
  for (const [key, bridge] of Object.entries(namespaces)) for (const cap of bridge.capabilities) caps.add(`${key}:${cap}`);
  let disposed = false; const active = new Set<() => void>();
  const assertActive = () => { if (disposed) throw new Error('DOMAdapter has been disposed'); };
  return Object.freeze({
    id: 'react-dom' as const, capabilities: Object.freeze([...caps].sort()), namespaces,
    supports(capability: string) { return caps.has(capability) || Object.values(namespaces).some(bridge => bridge?.supports(capability)); },
    observe(element: Element, callback: (entry: ResizeObserverEntry) => void) {
      assertActive(); if (!element || typeof callback !== 'function') throw new TypeError('observe() requires an Element and callback');
      if (typeof ResizeObserver === 'undefined') throw new Error('ResizeObserver is not available in this runtime');
      const observer = new ResizeObserver(entries => { for (const entry of entries) callback(entry); }); observer.observe(element);
      const stop = () => observer.disconnect(); active.add(stop);
      return Object.freeze({ element, disconnect() { stop(); active.delete(stop); } });
    },
    observeLifecycle(element: Element, callback: (connected: boolean) => void) {
      assertActive(); if (!element || typeof callback !== 'function') throw new TypeError('observeLifecycle() requires an Element and callback');
      if (typeof MutationObserver === 'undefined' || !element.ownerDocument?.documentElement) throw new Error('MutationObserver and a document are required');
      let connected = element.isConnected;
      const observer = new MutationObserver(() => { const next = element.isConnected; if (next !== connected) { connected = next; callback(next); } });
      observer.observe(element.ownerDocument.documentElement, { childList: true, subtree: true });
      const stop = () => observer.disconnect(); active.add(stop);
      return Object.freeze({ element, disconnect() { stop(); active.delete(stop); } });
    },
    bindAnimationTarget(element: Element) {
      assertActive(); if (!element || typeof element.animate !== 'function') throw new TypeError('Animation target must support the Web Animations API');
      let activeBinding = true; return Object.freeze({ current: element, get isConnected() { return activeBinding && element.isConnected; }, dispose() { activeBinding = false; } });
    },
    dispose() { if (disposed) return; disposed = true; for (const stop of active) stop(); active.clear(); }
  });
}
export type { NamespaceBridge } from '../adapters/namespace.js';
