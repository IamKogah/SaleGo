import test from 'node:test';
import assert from 'node:assert/strict';
import integration,{current} from './integration.mjs';
test('Santiago calendar, expiry, missing dates and seven-day limit',()=>{
 const row={checked:'2026-12-10',start:'2026-12-01',end:'2026-12-17'};
 const rows=[row,{...row,checked:'2026-12-09'},{...row,checked:'2026-12-18'},{...row,end:'2026-12-16'},{...row,end:null},{...row,checked:'2026-12-32'}];
 assert.deepEqual(current(rows,new Date('2026-12-18T02:59:00Z')),[row]);
 assert.deepEqual(current(rows.slice(0,1),new Date('2026-12-18T03:00:00Z')),[]);
});
test('no anonymous reads from integration binding',async()=>{
 const origin='https://example.invalid';
 let reads=0;
 const env={BETA_ORIGIN:origin,GITHUB_CLIENT_ID:'fixture',GITHUB_CLIENT_SECRET:'fixture',BETA_SESSION_KEY:'a'.repeat(43),BETA_ALLOWED_GITHUB_IDS:'123',ASSETS:{fetch(){reads++}}};
 for(const path of ['/','/ofertas.json','/sw.js','/version.json']){
  assert.equal((await integration.fetch(new Request(origin+path),env)).status,401);
 }
 assert.equal(reads,0);
});
