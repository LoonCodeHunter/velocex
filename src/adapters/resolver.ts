import type { VelocexAdapter } from './adapter.js';
import { AdapterRegistry } from './registry.js';
export class AdapterResolver {
  constructor(private readonly registry: AdapterRegistry<VelocexAdapter> = new AdapterRegistry<VelocexAdapter>()) {}
  register(adapter: VelocexAdapter): this { this.registry.register(adapter); return this; }
  resolve(input: unknown, capability?: string): VelocexAdapter | undefined {
    return this.registry.list().find(adapter => (!capability || adapter.capabilities.includes(capability)) && adapter.supports(input));
  }
  require(input: unknown, capability?: string): VelocexAdapter { const result = this.resolve(input, capability); if (!result) throw new Error(`No compatible adapter${capability ? ` for capability "${capability}"` : ''}`); return result; }
  list(): readonly VelocexAdapter[] { return this.registry.list(); }
  dispose(): void { this.registry.clear(); }
}
