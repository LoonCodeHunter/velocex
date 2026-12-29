import { readdir, readFile, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
const root = process.cwd();
const docs = resolve(root, 'docs');
async function walk(dir) { const out=[]; for (const entry of await readdir(dir,{withFileTypes:true})) { const p=join(dir,entry.name); if(entry.isDirectory()) out.push(...await walk(p)); else if(/\.md$/iu.test(entry.name)) out.push(p); } return out; }
const files=await walk(docs); let checked=0; const failures=[];
for(const file of files){const body=await readFile(file,'utf8'); for(const match of body.matchAll(/\]\(([^)]+)\)/gu)){const target=match[1].split('#')[0]; if(!target||/^(?:https?:|mailto:|#)/iu.test(target)) continue; checked++; try{await access(resolve(dirname(file),decodeURIComponent(target)));}catch{failures.push(`${file.replace(root+'/','')}: ${target}`);} }}
if(failures.length){console.error('Broken documentation links:\n'+failures.join('\n'));process.exit(1);} console.log(`Checked ${checked} local documentation links across ${files.length} Markdown files.`);
