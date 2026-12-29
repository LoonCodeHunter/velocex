import { vec } from 'velocex';

// A billion-dimensional finite vector stores only its non-zero coordinates.
const a = vec.sparse({ dimensions: 1_000_000_000, entries: [[12, 4], [999_999_999, -2]] });
const b = vec.sparse({ dimensions: 1_000_000_000, entries: [[12, 3], [42, 8]] });

console.log({
  dimensions: a.dimensions,
  storedCoordinates: a.nonZeroCount,
  dotProduct: a.dot(b),
  distantCoordinate: a.get(999_999_999)
});

// a.toArray() is intentionally rejected: it would require a billion dense values.
