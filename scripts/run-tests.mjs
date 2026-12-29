import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
const root = process.cwd();
const files = (await readdir(resolve(root, 'tests'))).filter(name => name.endsWith('.test.mjs')).sort().map(name => resolve(root, 'tests', name));
if (!files.length) { console.error('No JavaScript test files were found in tests/.'); process.exit(1); }
const result = spawnSync(process.execPath, ['--test', ...files], { cwd: root, stdio: 'inherit' });
if (result.error) { console.error(result.error); process.exit(1); }
process.exit(result.status ?? 1);
