export const AdapterCapabilities = Object.freeze({
  animation: 'animation', timeline: 'timeline', sequence: 'sequence', gestures: 'gestures', keyboard: 'keyboard', focus: 'focus', reducedMotion: 'reduced-motion', subscriptions: 'subscriptions', physics: 'physics', rendering: 'rendering', diagnostics: 'diagnostics'
} as const);
export type AdapterCapability = typeof AdapterCapabilities[keyof typeof AdapterCapabilities];
export function hasCapabilities(actual: readonly string[], required: readonly string[]): boolean { const available = new Set(actual); return required.every(capability => available.has(capability)); }
export function missingCapabilities(actual: readonly string[], required: readonly string[]): string[] { const available = new Set(actual); return required.filter(capability => !available.has(capability)); }
