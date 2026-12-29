import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { performance } from 'node:perf_hooks';
import { vectorFrom, integrate, dot } from '../dist/esm/index.js';

const fixture = resolve(dirname(fileURLToPath(import.meta.url)), 'fixtures/nd-vector-corpus.jsonl');
const input = createInterface({ input: createReadStream(fixture), crlfDelay: Infinity });
let records = 0;
let checksum = 0;
const started = performance.now();
for await (const line of input) {
  if (!line) continue;
  const row = JSON.parse(line);
  if (row.dimensions !== row.position.length || row.dimensions !== row.velocity.length || row.dimensions !== row.acceleration.length) {
    throw new Error(`Corrupt fixture row ${row.id}: dimension mismatch`);
  }
  const position = vectorFrom(row.position);
  const velocity = vectorFrom(row.velocity);
  const acceleration = vectorFrom(row.acceleration);
  const result = integrate(position, velocity, acceleration, row.deltaTime);
  checksum += dot(result.position, result.velocity);
  if (!Number.isFinite(checksum)) throw new Error(`Non-finite benchmark result at row ${row.id}`);
  records += 1;
}
const elapsed = performance.now() - started;
console.log(JSON.stringify({
  benchmark: 'nd-vector-integration',
  records,
  checksum: Number(checksum.toFixed(6)),
  elapsedMs: Number(elapsed.toFixed(2)),
  recordsPerSecond: Math.round(records / (elapsed / 1000)),
  note: 'Informational local run; results vary by hardware and runtime.'
}, null, 2));
