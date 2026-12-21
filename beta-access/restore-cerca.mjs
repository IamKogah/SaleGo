// Run from a clean checkout using the operator's existing Wrangler session.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {build} from './e11-hashes.mjs';
const origin='https://salego-beta-sandbox.matiasmonza-m21.workers.dev';
const options=['--name','salego-beta-sandbox','--config','beta-access/wrangler.integration.jsonc'];
process.env.CLOUDFLARE_ACCOUNT_ID='9618ea2979a04d64f1f26e37f0f286f1';
process.env.WRANGLER_SEND_METRICS='false';
function wrangler(...args){
 const cli=['npx','--yes','wrangler@4.176.0',...args,...options];
 // Fixed arguments and a validated UUID only. Windows npx is a cmd shim.
 const win=process.platform==='win32';
 return execFileSync(win?'cmd.exe':cli[0],win?['/d','/c',cli.join(' ')]:cli.slice(1),
  {encoding:'utf8',stdio:['inherit','pipe','inherit']});
}
function active(id){
 const {versions}=JSON.parse(wrangler('deployments','status','--json'));
 assert.equal(versions.length,1);
 const current=versions[0].version_id;
 assert.match(current,/^[a-f0-9-]{36}$/i);
 if(id!==undefined)assert.equal(current,id);
 assert.equal(versions[0].percentage,100);
 return current;
}
function check(id,...tags){
 const v=JSON.parse(wrangler('versions','view',id,'--json'));
 assert.equal(v.id,id);
 assert.ok(tags.includes(v.annotations['workers/tag']), 'Version inesperada: '+v.annotations['workers/tag']);
 const bindings=v.resources.bindings;
 assert.equal(bindings.find(b=>b.name==='BETA_ORIGIN')?.text,origin);
 for(const key of ['GITHUB_CLIENT_SECRET','BETA_SESSION_KEY','BETA_ALLOWED_GITHUB_IDS'])
  assert.ok(bindings.some(b=>b.name===key&&b.type==='secret_text'));
 assert.ok(bindings.some(b=>b.name==='ASSETS'));
 return bindings.map(b=>JSON.stringify([b.name,b.type,b.text])).sort();
}
assert.equal(build,'7.0.0-cercadeti.1');
const old=active();
const tag=JSON.parse(wrangler('versions','view',old,'--json')).annotations['workers/tag'];
console.log('Beta activa:',tag);
if(tag!=='7.0.0-minimal.1'){
 console.log('Minimal no esta activa. Sin cambios.');
 process.exit(0);
}
const before=check(old,'7.0.0-minimal.1');
execFileSync(process.execPath,['beta-access/stage-e11.mjs'],{stdio:'inherit'});
console.log('Rollback:',old);
const output=wrangler('versions','upload','--keep-vars','--tag',build);
console.log(output);
const id=output.match(/Worker Version ID:\s*([a-f0-9-]{36})\b/i)?.[1];
assert.ok(id,'Comprueba el ID en Cloudflare. No se ha cambiado el trafico.');
assert.deepEqual(check(id,build),before,'Bindings diferentes. Se mantiene la version anterior.');
active(old);
console.log(wrangler('versions','deploy',id+'@100%','--message','SaleGo-Dinamico-'+build,'--yes'));
active(id);
console.log(build,'100%',origin+'/release-check.json');
