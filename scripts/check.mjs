import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.cwd();
const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const require = createRequire(import.meta.url);
for (const [subpath, target] of Object.entries(pkg.exports)) {
  const importPath = resolve(root, target.import.default);
  const requirePath = resolve(root, target.require.default);
  const esmType = resolve(root, target.import.types);
  const cjsType = resolve(root, target.require.types);
  await Promise.all([access(importPath), access(requirePath), access(esmType), access(cjsType)]);
  if (subpath !== './react') {
    const namespace = await import(pathToFileURL(importPath));
    assert.ok(Object.keys(namespace).length > 0, `Empty ESM export: ${subpath}`);
    const common = require(requirePath);
    assert.ok(Object.keys(common).length > 0, `Empty CommonJS export: ${subpath}`);
  }
  console.log(`✓ ${subpath}: ESM, CJS, .d.ts and .d.cts present${subpath === './react' ? ' (runtime peer: React)' : ''}`);
}
const rootEsm = await import(pathToFileURL(resolve(root, 'dist/esm/index.js')));
const rootCjs = require(resolve(root, 'dist/cjs/index.cjs'));
for (const name of ['MotionAdapter','V','signal','computed','spring','velocity','sequence','AdapterRegistry','createAdapter','diagnoseRuntime','DOMAdapter','ReactAdapter','AriaAdapter','createMotionDriver']) {
  assert.equal(typeof rootEsm[name], 'function', `ESM missing ${name}`);
  assert.equal(typeof rootCjs[name], 'function', `CJS missing ${name}`);
}
for (const [name, expected] of [['vec', 'object']]) {
  assert.equal(typeof rootEsm[name], expected, `ESM missing ${name}`);
  assert.equal(typeof rootCjs[name], expected, `CJS missing ${name}`);
}
assert.equal(typeof rootEsm.default, 'object');
assert.equal(typeof rootCjs.default, 'object');
console.log('✓ root API verified in both module systems');
