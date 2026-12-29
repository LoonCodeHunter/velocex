#!/usr/bin/env node
import { readFile, writeFile, mkdir, access, copyFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageJson = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));
const VERSION = packageJson.version;
const HELP = `Velocex CLI v${VERSION}\n\nUsage: velocex <command> [options]\n\nCommands:\n  init [directory]            Create a starter project\n  add react                   Add React and React DOM dependencies\n  add react-aria              Add React Aria dependencies\n  add motion --driver <name>  Add a selected motion engine\n  examples [name] [file]      List or copy a runnable example\n  inspect                     Inspect package exports and local integrations\n  doctor                      Check Node and project compatibility\n  build                       Run the Velocex build\n  test                        Run the Velocex test suite\n  help                        Show this message\n  version                     Print the version\n\nOptions:\n  --no-install                Update package.json without running npm install\n  --driver <native|motion|framer-motion|gsap|react-spring>\n\nExamples:\n  velocex examples\n  velocex examples reactive-state\n  velocex examples sparse-vector src/sparse-vector.mjs
velocex examples keyframes src/keyframes.mjs`;

const EXAMPLES = Object.freeze({
  'reactive-state': { file: 'examples/node/reactive-state.mjs', description: 'Reactive signals, derived values, subscriptions, and cleanup.' },
  'sparse-vector': { file: 'examples/vanilla/sparse-vector.mjs', description: 'Sparse arithmetic in a billion-dimensional finite vector.' },
  keyframes: { file: 'examples/vanilla/keyframes.mjs', description: 'Execute validated keyframes through a scheduled motion timeline.' },
  interoperability: { file: 'examples/demo.mjs', description: 'A broader walkthrough of state, tables, vectors, motion, and adapters.' }
});

function parse(argv) {
  const [command = 'help', ...rest] = argv; const args = []; const flags = {};
  for (let i=0;i<rest.length;i+=1) { const value=rest[i]; if(value.startsWith('--')) { const [key,inline]=value.slice(2).split('=',2); if(!key) throw new Error('Empty option name'); if(inline!==undefined) flags[key]=inline; else if(rest[i+1] && !rest[i+1].startsWith('--')) flags[key]=rest[++i]; else flags[key]=true; } else if(value.startsWith('-')) throw new Error(`Unknown option: ${value}`); else args.push(value); }
  return {command,args,flags};
}
function runNode(script, args=[]) { const result=spawnSync(process.execPath,[script,...args],{cwd:packageRoot,stdio:'inherit'}); if(result.error) throw result.error; if(result.status!==0) process.exitCode=result.status??1; }
async function readProjectPackage(cwd) { const path=join(cwd,'package.json'); try{return {path,data:JSON.parse(await readFile(path,'utf8'))};}catch(error){if(error?.code==='ENOENT')throw new Error(`No package.json found in ${cwd}. Run this command from your project root.`);throw new Error(`Could not read package.json: ${error.message}`);} }
async function examples(name, destination) {
  if (!name) {
    console.log('Available examples:');
    for (const [id, example] of Object.entries(EXAMPLES)) console.log(`  ${id.padEnd(18)} ${example.description}`);
    console.log('\nCopy one into the current project with: velocex examples <name> [file]');
    return;
  }
  const example = EXAMPLES[name];
  if (!example) throw new Error(`Unknown example "${name}". Choose: ${Object.keys(EXAMPLES).join(', ')}`);
  const target = resolve(process.cwd(), destination ?? `${name}.mjs`);
  await mkdir(dirname(target), { recursive: true });
  try {
    await copyFile(join(packageRoot, example.file), target, constants.COPYFILE_EXCL);
  } catch (error) {
    if (error?.code === 'EEXIST') throw new Error(`Refusing to overwrite existing file: ${target}`);
    throw error;
  }
  console.log(`Copied ${name} example to ${target}`);
  console.log('If Velocex is not installed in this project, run npm install velocex; then run the file with Node.js.');
}
function hasTypeScriptCompiler(cwd) {
  try {
    const compiler = createRequire(join(cwd, 'package.json')).resolve('typescript/bin/tsc');
    const result = spawnSync(process.execPath, [compiler, '--version'], { encoding: 'utf8' });
    if (result.error) throw result.error;
    return result.status === 0;
  } catch (error) {
    if (error?.code === 'MODULE_NOT_FOUND' || error?.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') return false;
    throw error;
  }
}
async function addIntegration(integration, driver, noInstall) {
  if(integration!=='motion' && driver!==undefined) throw new Error('--driver is only valid with velocex add motion');
  const cwd=process.cwd(); const {path,data}=await readProjectPackage(cwd); if(data.dependencies!==undefined&&(!data.dependencies||typeof data.dependencies!=='object'||Array.isArray(data.dependencies)))throw new Error('package.json dependencies must be an object'); data.dependencies ??= {};
  let dependencies={}; let config={integration,driver:driver??null};
  if(integration==='react') dependencies={react:'latest','react-dom':'latest'};
  else if(integration==='react-aria') dependencies={react:'latest','react-dom':'latest','react-aria':'latest','react-aria-components':'latest'};
  else if(integration==='motion') {
    const selected=driver??'native'; config.driver=selected;
    const packages={native:{},motion:{motion:'latest'},'framer-motion':{'framer-motion':'latest'},gsap:{gsap:'latest'},'react-spring':{'@react-spring/web':'latest'}};
    if(!(selected in packages)) throw new Error(`Unsupported motion driver "${selected}". Choose: ${Object.keys(packages).join(', ')}`);
    dependencies=packages[selected];
  } else throw new Error(`Unknown integration "${integration}". Choose react, react-aria or motion.`);
  Object.assign(data.dependencies,dependencies);
  await writeFile(path,JSON.stringify(data,null,2)+'\n');
  const configPath=join(cwd,'velocex.config.json'); let previous={}; try{previous=JSON.parse(await readFile(configPath,'utf8'));}catch(error){if(error?.code!=='ENOENT')throw error;}
  previous.integrations ??={}; previous.integrations[integration]=config;
  await writeFile(configPath,JSON.stringify(previous,null,2)+'\n');
  console.log(`Updated ${path} and ${configPath}.`);
  if(Object.keys(dependencies).length && !noInstall){const names=Object.keys(dependencies); console.log(`Installing ${names.join(', ')}...`); const result=spawnSync('npm',['install',...names],{cwd,stdio:'inherit',shell:process.platform==='win32'}); if(result.error)throw result.error; if(result.status!==0)throw new Error(`npm install failed with exit code ${result.status??1}`);}
  else if(Object.keys(dependencies).length) console.log('Dependencies recorded; run npm install to install them.');
  else console.log('Native Web Animations API selected; no external animation dependency is required.');
}
async function init(directory) {
  const target=resolve(process.cwd(),directory??'velocex-app'); await mkdir(target,{recursive:true});
  const starter={name:target.split(/[\\/]/u).filter(Boolean).at(-1)?.toLowerCase().replace(/[^a-z0-9-]/gu,'-')||'velocex-app',private:true,type:'module',scripts:{start:'node src/index.mjs'},dependencies:{velocex:'^0.1.0'}};
  const files={
    'package.json':JSON.stringify(starter,null,2)+'\n',
    'README.md':'# Velocex application\n\nInstall dependencies with `npm install`, then run `npm start`.\n',
    'src/index.mjs':`import vc, { signal, computed, vec } from 'velocex';\n\nconst count = signal(0);\nconst doubled = computed(() => count.value * 2, [count]);\ncount.value += 1;\nconsole.log({ value: count.value, doubled: doubled.value, vector: vec.nd(3).toArray(), namespace: Object.keys(vc).length });\ndoubled.dispose(); count.dispose();\n`
  };
  await mkdir(join(target,'src'),{recursive:true});
  for(const [name,content] of Object.entries(files)){const path=join(target,name);try{await access(path);throw new Error(`Refusing to overwrite existing file: ${path}`);}catch(error){if(error.message.startsWith('Refusing'))throw error;if(error?.code!=='ENOENT')throw error;await writeFile(path,content);}}
  console.log(`Created starter project at ${target}`); console.log('Next: cd into the folder, then run npm install and npm start.');
}
async function main(){
  const {command,args,flags}=parse(process.argv.slice(2));
  switch(command){
    case 'help': case '--help': case '-h': console.log(HELP); break;
    case 'version': case '--version': case '-v': console.log(VERSION); break;
    case 'init': {if(args.length>1||Object.keys(flags).length)throw new Error('Usage: velocex init [directory]');await init(args[0]);break;}
    case 'add': {if(args.length!==1||Object.keys(flags).some(key=>!['driver','no-install'].includes(key)))throw new Error('Usage: velocex add <react|react-aria|motion> [--driver name] [--no-install]');if(flags.driver!==undefined&&typeof flags.driver!=='string')throw new Error('--driver requires a driver name');if(flags['no-install']!==undefined&&flags['no-install']!==true)throw new Error('--no-install does not accept a value');if(!args[0])throw new Error('Usage: velocex add <react|react-aria|motion>');await addIntegration(args[0],typeof flags.driver==='string'?flags.driver:undefined,flags['no-install']===true);break;}
    case 'examples': {if(args.length>2||Object.keys(flags).length)throw new Error('Usage: velocex examples [name] [file]');await examples(args[0],args[1]);break;}
    case 'inspect': {if(args.length||Object.keys(flags).length)throw new Error('Usage: velocex inspect');const pkg=JSON.parse(await readFile(join(packageRoot,'package.json'),'utf8'));const exports=Object.keys(pkg.exports);const integrations={react:await canResolve('react'),reactDOM:await canResolve('react-dom'),reactAria:await canResolve('react-aria'),motion:await canResolve('motion'),gsap:await canResolve('gsap'),reactSpring:await canResolve('@react-spring/web')};console.log(JSON.stringify({name:pkg.name,version:pkg.version,entryPoints:exports,integrations},null,2));break;}
    case 'doctor': {if(args.length||Object.keys(flags).length)throw new Error('Usage: velocex doctor');const major=Number(process.versions.node.split('.')[0]);const checks=[['Node.js >=18',major>=18],['package metadata',Boolean(packageJson.exports&&packageJson.version)],['TypeScript compiler',hasTypeScriptCompiler(process.cwd())],['Web Animations API',typeof Element!=='undefined'&&typeof Element.prototype.animate==='function']];for(const [name,ok] of checks)console.log(`${ok?'PASS':'INFO'} ${name}`);if(checks.slice(0,2).some(([,ok])=>!ok))process.exitCode=1;break;}
    case 'build': if(args.length||Object.keys(flags).length)throw new Error('Usage: velocex build'); runNode(join(packageRoot,'scripts/build.mjs')); break;
    case 'test': if(args.length||Object.keys(flags).length)throw new Error('Usage: velocex test'); runNode(join(packageRoot,'scripts/build.mjs')); if(!process.exitCode)runNode(join(packageRoot,'scripts/run-tests.mjs')); break;
    default: throw new Error(`Unknown command "${command}".\n\n${HELP}`);
  }
}
async function canResolve(name){try{return Boolean(createRequire(join(process.cwd(),'package.json')).resolve(name));}catch{return false;}}
main().catch(error=>{console.error(`[velocex] ${error instanceof Error?error.message:String(error)}`);process.exitCode=1;});
