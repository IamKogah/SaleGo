// Reuse the private Worker filter at a fixed test date. No cloud bindings.
import {current} from '../beta-access/integration.mjs';
import {hashes} from '../beta-access/e11-hashes.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const date='2026-12-17T15:00:00Z';
const catalogs={};
for (const [path,hash] of Object.entries(hashes)) {
  const raw=readFileSync(new URL('../site'+path,import.meta.url));
  if (createHash('sha256').update(raw).digest('hex')!==hash) throw Error('Unreviewed asset '+path);
  if (['/ofertas.json','/itau_expansion.json','/itau_precision.json','/tenpo_59.json'].includes(path))
    catalogs[path]=current(JSON.parse(raw),new Date(date));
}
console.log(JSON.stringify({date,catalogs,paths:Object.keys(hashes)}));
