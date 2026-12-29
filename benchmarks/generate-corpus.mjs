import { createWriteStream } from 'node:fs';
import { once } from 'node:events';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'benchmarks/fixtures/nd-vector-corpus.jsonl');
const rows = Number(process.argv[2] ?? 3500);
if (!Number.isSafeInteger(rows) || rows < 100 || rows > 100_000) {
  throw new RangeError('rows must be an integer from 100 to 100000');
}

// Deterministic xorshift32 PRNG. This data is synthetic benchmark input only.
let state = 0x6d2b79f5;
function random() {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return (state >>> 0) / 0x1_0000_0000;
}
function vector(length, scale) {
  return Array.from({ length }, () => Number(((random() * 2 - 1) * scale).toFixed(6)));
}

await mkdir(dirname(output), { recursive: true });
const stream = createWriteStream(output, { encoding: 'utf8' });
for (let id = 0; id < rows; id += 1) {
  const dimensions = 32 + (id % 97);
  const record = {
    id,
    dimensions,
    position: vector(dimensions, 1000),
    velocity: vector(dimensions, 20),
    acceleration: vector(dimensions, 5),
    deltaTime: 1 / 60
  };
  if (!stream.write(`${JSON.stringify(record)}\n`)) await once(stream, 'drain');
}
stream.end();
await once(stream, 'finish');
console.log(`Generated ${rows} deterministic records at ${output}`);
