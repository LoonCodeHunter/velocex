declare module 'react' {
  export type ReactNode = unknown;
  export interface RefObject<T> { current: T | null; }
  export type SetStateAction<T> = T | ((previous: T) => T);
  export type Dispatch<T> = (value: T) => void;
  export interface Context<T> { Provider: unknown; _defaultValue?: T; }
  export function useRef<T>(initialValue: T | null): RefObject<T>;
  export function useState<T>(initialValue: T | (() => T)): [T, Dispatch<SetStateAction<T>>];
  export function useMemo<T>(factory: () => T, dependencies: readonly unknown[]): T;
  export function useCallback<T extends (...args: never[]) => unknown>(callback: T, dependencies: readonly unknown[]): T;
  export function useEffect(effect: () => void | (() => void), dependencies?: readonly unknown[]): void;
  export function useSyncExternalStore<T>(subscribe: (callback: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T;
  export function createContext<T>(defaultValue: T): Context<T>;
  export function useContext<T>(context: Context<T>): T;
  export function createElement(type: unknown, props?: Record<string, unknown> | null, ...children: unknown[]): unknown;
}
