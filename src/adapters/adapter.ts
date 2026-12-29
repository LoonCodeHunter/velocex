export type AdapterCategory = 'motion' | 'react' | 'dom' | 'accessibility' | 'gesture' | 'state' | 'renderer' | 'physics' | 'custom';
export interface VelocexAdapter<TInput = unknown, TOutput = unknown> {
  readonly id: string;
  readonly name: string;
  readonly version?: string;
  readonly category: AdapterCategory;
  readonly capabilities: readonly string[];
  setup?(): void;
  supports(input: unknown): input is TInput;
  connect(input: TInput): TOutput;
  dispose?(): void;
}
export interface AdapterDefinition<TInput = unknown, TOutput = unknown> extends VelocexAdapter<TInput, TOutput> { readonly metadata?: Readonly<Record<string, unknown>>; }
export function createAdapter<TInput, TOutput>(definition: AdapterDefinition<TInput, TOutput>): VelocexAdapter<TInput, TOutput> {
  if (!definition || typeof definition !== 'object') throw new TypeError('adapter definition must be an object');
  for (const field of ['id', 'name'] as const) if (typeof definition[field] !== 'string' || !definition[field].trim()) throw new TypeError(`${field} must be a non-empty string`);
  if (definition.version !== undefined && (typeof definition.version !== 'string' || !definition.version.trim())) throw new TypeError('version must be a non-empty string when provided');
  if (definition.setup !== undefined && typeof definition.setup !== 'function') throw new TypeError('setup must be a function when provided');
  if (!['motion', 'react', 'dom', 'accessibility', 'gesture', 'state', 'renderer', 'physics', 'custom'].includes(definition.category)) throw new TypeError('invalid adapter category');
  if (!Array.isArray(definition.capabilities) || definition.capabilities.some(value => typeof value !== 'string' || !value.trim())) throw new TypeError('capabilities must be non-empty strings');
  if (typeof definition.supports !== 'function' || typeof definition.connect !== 'function') throw new TypeError('adapter must implement supports() and connect()');
  return Object.freeze({ ...definition, capabilities: Object.freeze([...definition.capabilities]) });
}

/** Base class for adapters that own connection state and expose one explicit capability contract. */
export abstract class Adapter<TInput = unknown, TOutput = unknown> implements VelocexAdapter<TInput, TOutput> {
  readonly id: string;
  readonly name: string;
  readonly version?: string;
  readonly category: AdapterCategory;
  readonly capabilities: readonly string[];
  #disposed = false;
  protected constructor(options: { id: string; name: string; version?: string; category: AdapterCategory; capabilities: readonly string[] }) {
    if (!options.id.trim() || !options.name.trim()) throw new TypeError('adapter id and name must be non-empty');
    if (options.version !== undefined && !options.version.trim()) throw new TypeError('adapter version must be non-empty when provided');
    this.id = options.id; this.name = options.name; this.version = options.version; this.category = options.category; this.capabilities = Object.freeze([...options.capabilities]);
  }
  get disposed(): boolean { return this.#disposed; }
  protected assertActive(): void { if (this.#disposed) throw new Error(`Adapter ${this.id} has been disposed`); }
  abstract supports(input: unknown): input is TInput;
  abstract connect(input: TInput): TOutput;
  dispose(): void { if (this.#disposed) return; this.#disposed = true; this.onDispose(); }
  protected onDispose(): void { /* subclasses release owned resources */ }
}
