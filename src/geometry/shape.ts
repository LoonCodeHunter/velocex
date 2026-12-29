export interface Point2D { readonly x: number; readonly y: number; }
export interface Rect { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }
export function point(x: number, y: number): Point2D { if (![x, y].every(Number.isFinite)) throw new RangeError('point coordinates must be finite'); return Object.freeze({ x, y }); }
export function rect(x: number, y: number, width: number, height: number): Rect { if (![x, y, width, height].every(Number.isFinite) || width < 0 || height < 0) throw new RangeError('rectangle dimensions must be finite and non-negative'); return Object.freeze({ x, y, width, height }); }
export function containsPoint(bounds: Rect, p: Point2D): boolean { return p.x >= bounds.x && p.x <= bounds.x + bounds.width && p.y >= bounds.y && p.y <= bounds.y + bounds.height; }
export function intersects(a: Rect, b: Rect): boolean { return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y; }
export function constrainPoint(p: Point2D, bounds: Rect): Point2D { return point(Math.max(bounds.x, Math.min(bounds.x + bounds.width, p.x)), Math.max(bounds.y, Math.min(bounds.y + bounds.height, p.y))); }
export function area(bounds: Rect): number { return bounds.width * bounds.height; }
export function center(bounds: Rect): Point2D { return point(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2); }
export const shape = Object.freeze({ point, rect, containsPoint, intersects, area, center });
