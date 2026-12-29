# Sparse vectors

`vec.sparse({ dimensions, entries })` creates a sparse vector for a large but finite dimension count. The implementation stores non-zero entries in a map and supports add, subtract, multiply, divide, scale, dot product, magnitude, distance, normalisation, cloning and indexed access.

```ts
import { vec } from 'velocex';

const vector = vec.sparse({
  dimensions: 1_000_000_000,
  entries: [[12, 4], [999_999_999, -2]]
});

console.log(vector.get(999_999_999));
console.log(vector.dot(vector));
```

The dimensions value must be a positive safe integer. `toArray()` and the `values` getter reject vectors larger than the dense allocation ceiling. `map()` also rejects a huge vector because a general mapping operation would need to visit every coordinate. This is finite sparse storage, not an infinite-dimensional array.
