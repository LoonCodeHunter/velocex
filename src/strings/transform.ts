import { camelCase, kebabCase, slugify, titleCase } from './format.js';
export const transform = Object.freeze({ camelCase, kebabCase, slugify, titleCase });
export function replaceAll(value: string, search: string, replacement: string): string { if (!search) throw new RangeError('search must not be empty'); return value.split(search).join(replacement); }
export function stripControlCharacters(value: string): string { return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''); }
