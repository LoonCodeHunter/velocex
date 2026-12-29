export interface FormatOptions { readonly decimals?: number; readonly thousands?: string; readonly decimal?: string; }
export function formatNumber(value: number, options: FormatOptions = {}): string {
  if (!Number.isFinite(value)) throw new RangeError('value must be finite');
  const decimals = options.decimals ?? 2;
  if (!Number.isSafeInteger(decimals) || decimals < 0 || decimals > 12) throw new RangeError('decimals must be from 0 to 12');
  const parts = value.toFixed(decimals).split('.');
  parts[0] = parts[0]!.replace(/\B(?=(\d{3})+(?!\d))/g, options.thousands ?? ',');
  return parts.length > 1 ? `${parts[0]}${options.decimal ?? '.'}${parts[1]}` : parts[0]!;
}
export function titleCase(value: string): string { return value.trim().toLocaleLowerCase().replace(/(^|[\s_-])([\p{L}\p{N}])/gu, (_, prefix: string, char: string) => prefix + char.toLocaleUpperCase()); }
export function camelCase(value: string): string { const words = value.trim().split(/[\s_-]+/).filter(Boolean); return words.map((word, index) => index === 0 ? word.toLocaleLowerCase() : word[0]!.toLocaleUpperCase() + word.slice(1).toLocaleLowerCase()).join(''); }
export function kebabCase(value: string): string { return value.trim().replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLocaleLowerCase(); }
export function truncate(value: string, limit: number, suffix = '…'): string { if (!Number.isSafeInteger(limit) || limit < 0) throw new RangeError('limit must be a non-negative integer'); return value.length <= limit ? value : value.slice(0, Math.max(0, limit - suffix.length)) + suffix; }
export function escapeRegExp(value: string): string { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
export function slugify(value: string): string { return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, ''); }
