import { bind, type BindingDescriptor } from './binding.js';

export interface NamespaceBridge<TNamespace extends object = object> {
  readonly id: string;
  readonly namespace: TNamespace;
  readonly capabilities: readonly string[];
  readonly names: readonly string[];
  supports(capabilityOrExport: string): boolean;
  has(name: string): boolean;
  get<T = unknown>(name: string): T | undefined;
  require<T = unknown>(name: string): T;
  bind(name: string, options?: { readonly kind?: string; readonly capabilities?: readonly string[] }): BindingDescriptor<Function>;
}

export function createNamespaceBridge<TNamespace extends object>(
  id: string,
  namespace: TNamespace,
  capabilityMap: Readonly<Record<string, readonly string[]>>,
  options: { readonly groups?: Readonly<Record<string, readonly string[]>> } = {}
): NamespaceBridge<TNamespace> {
  if (typeof id !== 'string' || !id.trim()) throw new TypeError('Bridge id must be a non-empty string');
  if (!namespace || (typeof namespace !== 'object' && typeof namespace !== 'function')) throw new TypeError(`${id} bridge expects an installed package namespace object`);
  const names = Object.freeze(Object.keys(namespace).filter(key => key !== 'default').sort());
  const available = new Set(names);
  const capabilities = new Set<string>();
  for (const [capability, exports] of Object.entries(capabilityMap)) {
    if (exports.some(name => available.has(name))) capabilities.add(capability);
  }
  for (const [group, exports] of Object.entries(options.groups ?? {})) {
    if (exports.some(name => available.has(name))) capabilities.add(group);
  }
  const frozenCapabilities = Object.freeze([...capabilities].sort());
  const bridge: NamespaceBridge<TNamespace> = {
    id,
    namespace,
    capabilities: frozenCapabilities,
    names,
    supports(value) { return capabilities.has(value) || available.has(value); },
    has(name) { return available.has(name); },
    get<T = unknown>(name: string) { return available.has(name) ? (namespace as Record<string, T>)[name] : undefined; },
    require<T = unknown>(name: string) {
      if (!available.has(name)) throw new Error(`${id} integration does not expose "${name}" in the supplied package version`);
      return (namespace as Record<string, T>)[name]!;
    },
    bind(name, bindingOptions = {}) {
      const value = bridge.require<unknown>(name);
      if (typeof value !== 'function') throw new TypeError(`${id}.${name} is not a function and cannot be bound as a function descriptor`);
      return bind(value, { kind: bindingOptions.kind ?? `${id}-function`, capabilities: bindingOptions.capabilities ?? [id] });
    }
  };
  return Object.freeze(bridge);
}
