// Offline only. Pin the reviewed site tree even on shallow checkouts.
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const cwd=dirname(fileURLToPath(import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd,maxBuffer:32*1024*1024});
const tree='7777346cc924681d2b9d740639d007345308c956';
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
if(excluded.size || assets.length!==27) throw Error('Unexpected manifest');
mkdirSync(out); // Never overlay a stale or untrusted directory.
for(const [name,sha] of assets){
 const path=join(out,name);
 mkdirSync(dirname(path),{recursive:true});
 writeFileSync(path,git('cat-file','blob',sha),{flag:'wx'});
}
console.log('Private e11.1 prepared offline:',assets.length);
