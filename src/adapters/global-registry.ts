import type { VelocexAdapter } from './adapter.js';
import { AdapterRegistry } from './registry.js';
export const defaultAdapterRegistry = new AdapterRegistry<VelocexAdapter>();
export function registerAdapter<T extends VelocexAdapter>(adapter: T): T { defaultAdapterRegistry.register(adapter); return adapter; }
export function unregisterAdapter(id: string): boolean { return defaultAdapterRegistry.unregister(id); }
export function resolveAdapter(input: unknown, capability?: string): VelocexAdapter | undefined { return defaultAdapterRegistry.list().find(adapter => (!capability || adapter.capabilities?.includes(capability)) && adapter.supports(input)); }
