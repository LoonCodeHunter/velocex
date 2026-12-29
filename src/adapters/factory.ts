import { bind, type BindingDescriptor, type BindingOptions } from './binding.js';
import { createReactBridge, type ReactBridge } from '../react/bridge.js';
import { AriaAdapter as createAriaBridge, type AriaBridge, type AriaAdapterInput } from '../react-aria/index.js';
export function HookAdapter<T extends Function>(hook: T, options: BindingOptions = {}): BindingDescriptor<T> { return bind(hook, { ...options, kind: 'hook', capabilities: [...(options.capabilities ?? []), 'hook-binding'] }); }
export function FunctionAdapter<T extends Function>(fn: T, options: BindingOptions = {}): BindingDescriptor<T> { return bind(fn, { ...options, kind: 'function' }); }
export function ReactAdapter<T extends object>(react: T): ReactBridge<T>;
export function ReactAdapter<T extends Function>(hook: T): BindingDescriptor<T>;
export function ReactAdapter(input: object | Function): ReactBridge<object> | BindingDescriptor<Function> {
  if (input === undefined || input === null) throw new TypeError('ReactAdapter requires the installed React namespace or a function descriptor');
  if (typeof input === 'function') return bind(input, { kind: /^use[A-Z0-9]/.test(input.name) ? 'react-hook' : 'react-function', capabilities: ['react'] });
  return createReactBridge(input);
}
export function AriaAdapter<T extends Function>(hook: T, options?: BindingOptions): BindingDescriptor<T>;
export function AriaAdapter(input: AriaAdapterInput): AriaBridge;
export function AriaAdapter(input: AriaAdapterInput | Function, options: BindingOptions = {}): AriaBridge | BindingDescriptor<Function> {
  if (typeof input === 'function') return bind(input, { ...options, kind: 'react-aria-hook', capabilities: [...(options.capabilities ?? []), 'accessibility', 'interaction-semantics'] });
  return createAriaBridge(input);
}
export { DOMAdapter } from '../react-dom/index.js';
export function PhysicsAdapter<T extends Function>(implementation: T): BindingDescriptor<T> { return bind(implementation, { kind: 'physics', capabilities: ['physics'] }); }
export function RendererAdapter<T extends Function>(renderer: T): BindingDescriptor<T> { return bind(renderer, { kind: 'renderer', capabilities: ['rendering'] }); }
