// Offline only. Pin the reviewed site tree even on shallow checkouts.
import {createHash} from 'node:crypto';
import {build,hashes} from './e11-hashes.mjs';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const cwd=dirname(fileURLToPath(import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd,maxBuffer:32*1024*1024});
const tree='4961d7a6aaa78dc835e383149ca58daa1fad1217';
if(git('rev-parse','HEAD:site').toString().trim()!==tree) throw Error('Unreviewed site');
const out=join(cwd,'.private-e11');
const excluded=new Set(['firebase-config.json','push-config.json','sw.js']);
const rows=git('ls-tree','--full-tree','-r',tree).toString().trim().split('\n');
const assets=[];
for(const row of rows){
 const [,sha,name]=row.match(/^100644 blob ([0-9a-f]{40})\t([\w./-]+)$/) || [];
 if(!name || name.includes('..')) throw Error('Unexpected asset');
 if(!excluded.delete(name)) assets.push([name,sha]);
}
if(excluded.size || assets.length!==39 || Object.keys(hashes).length!==assets.length) throw Error('Unexpected manifest');
const checked=assets.map(([name,sha])=>{
 const bytes=git('cat-file','blob',sha);
 if(createHash('sha256').update(bytes).digest('hex')!==hashes['/'+name]) throw Error('Manifest mismatch: '+name);
 return [name,bytes];
});
mkdirSync(out); // Never overlay a stale or untrusted directory.
for(const [name,bytes] of checked){
 const path=join(out,name);
 mkdirSync(dirname(path),{recursive:true});
 writeFileSync(path,bytes,{flag:'wx'});
}
console.log('Private release verified:',build,checked.length);
