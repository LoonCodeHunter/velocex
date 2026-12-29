export interface RegisteredAdapter {
  readonly id: string;
  readonly version?: string;
  readonly capabilities?: readonly string[];
  setup?(): void;
  dispose?(): void;
}

/** Owns adapter registration and invokes disposal when entries are removed. */
export class AdapterRegistry<TAdapter extends RegisteredAdapter = RegisteredAdapter> {
  #items = new Map<string, TAdapter>();

  register(adapter: TAdapter): this {
    if (!adapter || typeof adapter !== 'object') throw new TypeError('Adapter must be an object');
    if (typeof adapter.id !== 'string' || adapter.id.trim() === '') {
      throw new TypeError('Adapter id must be a non-empty string');
    }
    if (this.#items.has(adapter.id)) throw new Error(`Adapter already registered: ${adapter.id}`);
    if (adapter.version !== undefined && (typeof adapter.version !== 'string' || adapter.version.trim() === '')) {
      throw new TypeError('Adapter version must be a non-empty string when provided');
    }
    if (adapter.capabilities !== undefined && (
      !Array.isArray(adapter.capabilities)
      || adapter.capabilities.some(capability => typeof capability !== 'string' || capability.trim() === '')
    )) {
      throw new TypeError('Adapter capabilities must be non-empty strings');
    }
    if (adapter.setup !== undefined && typeof adapter.setup !== 'function') {
      throw new TypeError('Adapter setup must be a function when provided');
    }
    try {
      adapter.setup?.();
    } catch (setupError) {
      try {
        adapter.dispose?.();
      } catch (disposeError) {
        throw new AggregateError([setupError, disposeError], `Adapter setup and cleanup failed: ${adapter.id}`);
      }
      throw setupError;
    }
    this.#items.set(adapter.id, adapter);
    return this;
  }

  get(id: string): TAdapter | undefined {
    return this.#items.get(id);
  }

  has(id: string): boolean {
    return this.#items.has(id);
  }

  list(): readonly TAdapter[] {
    return Object.freeze([...this.#items.values()]);
  }

  findByCapability(capability: string): readonly TAdapter[] {
    if (typeof capability !== 'string' || capability.trim() === '') {
      throw new TypeError('Capability must be a non-empty string');
    }
    return Object.freeze([...this.#items.values()].filter(adapter => adapter.capabilities?.includes(capability)));
  }

  unregister(id: string): boolean {
    const adapter = this.#items.get(id);
    if (!adapter) return false;
    this.#items.delete(id);
    adapter.dispose?.();
    return true;
  }

  clear(): void {
    const adapters = [...this.#items.values()];
    this.#items.clear();
    const errors: unknown[] = [];
    for (const adapter of adapters) {
      try {
        adapter.dispose?.();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw new AggregateError(errors, 'One or more adapters failed to dispose');
  }
}
