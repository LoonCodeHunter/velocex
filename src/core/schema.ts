export interface SchemaField<T = unknown> { readonly validate: (value: unknown) => value is T; readonly optional?: boolean; readonly description?: string; }
export type SchemaShape = Readonly<Record<string, SchemaField>>;
export interface SchemaResult<T extends Record<string, unknown>> { readonly success: boolean; readonly data?: T; readonly errors: readonly { readonly path: string; readonly message: string }[]; }
export interface VeloSchema<T extends Record<string, unknown>> { readonly fields: SchemaShape; validate(value: unknown): SchemaResult<T>; parse(value: unknown): T; }
const field = <T>(validate: (value: unknown) => value is T, description?: string): SchemaField<T> => Object.freeze({ validate, ...(description ? { description } : {}) });
export const schemaField = Object.freeze({
  string: (options: { readonly minLength?: number; readonly maxLength?: number; readonly pattern?: RegExp } = {}) => field((value): value is string => typeof value === 'string' && value.length >= (options.minLength ?? 0) && value.length <= (options.maxLength ?? Infinity) && (!options.pattern || options.pattern.test(value)), 'string'),
  number: (options: { readonly min?: number; readonly max?: number; readonly integer?: boolean } = {}) => field((value): value is number => typeof value === 'number' && Number.isFinite(value) && value >= (options.min ?? -Infinity) && value <= (options.max ?? Infinity) && (!options.integer || Number.isSafeInteger(value)), 'number'),
  boolean: () => field((value): value is boolean => typeof value === 'boolean', 'boolean'),
  array: <T>(item: SchemaField<T>) => field((value): value is T[] => Array.isArray(value) && value.every(item.validate), 'array'),
  unknown: () => field((_: unknown): _ is unknown => true, 'unknown'),
  optional: <T>(inner: SchemaField<T>): SchemaField<T | undefined> => Object.freeze({ validate: (value: unknown): value is T | undefined => value === undefined || inner.validate(value), optional: true, description: inner.description })
});
export function schema<T extends Record<string, unknown>>(fields: SchemaShape): VeloSchema<T> {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new TypeError('schema requires a field map');
  for (const [key, value] of Object.entries(fields)) if (!key.trim() || !value || typeof value.validate !== 'function') throw new TypeError(`Invalid schema field: ${key}`);
  const frozen = Object.freeze({ ...fields });
  return Object.freeze({
    fields: frozen,
    validate(value: unknown): SchemaResult<T> {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return Object.freeze({ success: false, errors: Object.freeze([{ path: '$', message: 'Expected an object' }]) });
      const input = value as Record<string, unknown>; const errors: Array<{ path: string; message: string }> = [];
      for (const [key, definition] of Object.entries(frozen)) { if (!Object.hasOwn(input, key) && !definition.optional) errors.push({ path: key, message: 'Required field is missing' }); else if (!definition.validate(input[key])) errors.push({ path: key, message: `Expected ${definition.description ?? 'valid value'}` }); }
      for (const key of Object.keys(input)) if (!Object.hasOwn(frozen, key)) errors.push({ path: key, message: 'Unexpected field' });
      return errors.length ? Object.freeze({ success: false, errors: Object.freeze(errors) }) : Object.freeze({ success: true, data: { ...input } as T, errors: Object.freeze([]) });
    },
    parse(value: unknown): T { const result = this.validate(value); if (!result.success || !result.data) throw new TypeError(`Schema validation failed: ${result.errors.map(error => `${error.path}: ${error.message}`).join('; ')}`); return result.data; }
  });
}
