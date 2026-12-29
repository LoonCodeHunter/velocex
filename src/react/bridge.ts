import { createNamespaceBridge, type NamespaceBridge } from '../adapters/namespace.js';
import type { ReadonlySignal } from '../core/signal.js';

export const REACT_CAPABILITY_EXPORTS = Object.freeze({
  hooks: ['useState','useReducer','useOptimistic','useActionState','useContext','use','useRef','useImperativeHandle','useEffect','useLayoutEffect','useInsertionEffect','useEffectEvent','useMemo','useCallback','useTransition','useDeferredValue','useDebugValue','useId','useSyncExternalStore'],
  context: ['createContext','useContext'],
  transitions: ['startTransition','useTransition','addTransitionType'],
  scheduling: ['startTransition','useTransition','useDeferredValue','cache','cacheSignal'],
  components: ['Component','PureComponent','memo','lazy','forwardRef','createElement'],
  refs: ['createRef','useRef','useImperativeHandle'],
  children: ['Children','cloneElement','isValidElement'],
  testing: ['act'],
  cache: ['cache','cacheSignal']
} as const);

export interface ReactBridge<T extends object = Record<string, unknown>> extends NamespaceBridge<T> {
  readonly version: string | undefined;
  subscribe<TValue>(source: ReadonlySignal<TValue>, notify: () => void): () => void;
}

/** Bridges the exact React namespace supplied by the application; it never imports or reimplements React. */
export function createReactBridge<T extends object>(react: T): ReactBridge<T> {
  const bridge = createNamespaceBridge('react', react, REACT_CAPABILITY_EXPORTS);
  const version = typeof (react as { version?: unknown }).version === 'string' ? (react as { version: string }).version : undefined;
  return Object.freeze({
    ...bridge,
    version,
    subscribe<TValue>(source: ReadonlySignal<TValue>, notify: () => void) {
      if (!source || typeof source.subscribe !== 'function') throw new TypeError('subscribe() expects a Velocex ReadonlySignal');
      if (typeof notify !== 'function') throw new TypeError('notify must be a function');
      return source.subscribe(() => notify());
    }
  });
}
