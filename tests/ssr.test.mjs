import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('root ESM import does not read browser globals', () => {
  const source = `Object.defineProperty(globalThis, 'window', { configurable: true, get() { throw new Error('window read during import'); } }); await import('./dist/esm/index.js');`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', source], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});
