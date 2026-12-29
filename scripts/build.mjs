import { spawnSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const packageJson = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const runTsc = config => {
  const compiler = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
  const result = spawnSync(process.execPath, [compiler, '-p', join(root, config)], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`TypeScript build failed (${config})`);
};
async function files(directory) { const out = []; for (const item of await readdir(directory, { withFileTypes: true })) { const path = join(directory, item.name); if (item.isDirectory()) out.push(...await files(path)); else out.push(path); } return out; }
async function build() {
  await rm(dist, { recursive: true, force: true }); await mkdir(dist, { recursive: true });
  runTsc('tsconfig.esm.json'); runTsc('tsconfig.types.json'); runTsc('tsconfig.cjs.json');
  const temporary = join(dist, 'cjs-temp'); const cjs = join(dist, 'cjs'); await mkdir(cjs, { recursive: true });
  for (const source of await files(temporary)) {
    if (!source.endsWith('.js')) continue;
    const out = join(cjs, relative(temporary, source).replace(/\.js$/u, '.cjs'));
    await mkdir(dirname(out), { recursive: true });
    const content = (await readFile(source, 'utf8')).replace(/(require\(["'](?:\.\.\/|\.\/)[^"']+)\.js(["']\))/gu, '$1.cjs$2');
    await writeFile(out, content);
  }
  await rm(temporary, { recursive: true, force: true });
  for (const declaration of await files(join(dist, 'types'))) {
    if (!declaration.endsWith('.d.ts')) continue;
    const output = declaration.replace(/\.d\.ts$/u, '.d.cts');
    const content = (await readFile(declaration, 'utf8')).replace(/(from\s+["'][^"']+)\.js(["'])/gu, '$1.cjs$2').replace(/(import\(["'][^"']+)\.js(["']\))/gu, '$1.cjs$2');
    await writeFile(output, content);
  }
  const entryPoints = Object.keys(packageJson.exports);
  await writeFile(join(dist, 'BUILD-MANIFEST.json'), JSON.stringify({ package: packageJson.name, version: packageJson.version, formats: ['esm','commonjs','typescript-declarations'], entryPoints }, null, 2) + '\n');
  console.log(`Built ${packageJson.name}@${packageJson.version}: ESM, CommonJS and dual-mode TypeScript declarations (${entryPoints.length} entry points).`);
}
build().catch(error => { console.error(error); process.exitCode = 1; });
