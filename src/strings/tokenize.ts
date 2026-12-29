export type TokenKind = 'word' | 'number' | 'whitespace' | 'punctuation';
export interface StringToken { readonly type: TokenKind; readonly value: string; readonly start: number; readonly end: number; }
const TOKEN_PATTERN = /\s+|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[\p{L}_][\p{L}\p{N}_]*|[^\s\p{L}\p{N}_]+/giu;
export function tokenize(value: string): StringToken[] {
  if (typeof value !== 'string') throw new TypeError('tokenize expects a string');
  const tokens: StringToken[] = []; let match: RegExpExecArray | null;
  while ((match = TOKEN_PATTERN.exec(value)) !== null) {
    const token = match[0];
    const type: TokenKind = /^\s+$/u.test(token) ? 'whitespace' : /^[+-]?(?:\d|\.\d)/u.test(token) ? 'number' : /^[\p{L}_]/u.test(token) ? 'word' : 'punctuation';
    tokens.push(Object.freeze({ type, value: token, start: match.index, end: match.index + token.length }));
  }
  return tokens;
}
export function words(value: string): string[] { return tokenize(value).filter(token => token.type === 'word' || token.type === 'number').map(token => token.value); }
