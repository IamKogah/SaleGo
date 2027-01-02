'use strict';
const core = require('./core');
const generated = require('./generated/catalog.json');
const additions = require('./offers-2026-12-25.json');
const januaryAdditions = require('./offers-2026-12-25-b.json');
const essentialsAdditions = require('./offers-2026-12-25-c.json');
const rutpayAdditions = require('./offers-2026-12-26.json');
const cencosudAdditions = require('./offers-2026-12-27.json');
const january2027Additions = require('./offers-2027-01-02.json');

// A verified mobile-only layer; never write into the generated web snapshot.
// On a later sync, defer a matching store to the generated source until its
// variants can be reconciled: do not automatically extend or duplicate offers.
function withMobileOffers(snapshot, batch = additions) {
  const storeKey = o => [core.norm(o.bank), core.norm(o.name).replace(/[^a-z0-9]+/g,' ').trim()].join('|');
  const existing = [...snapshot.base, ...snapshot.itau, ...snapshot.tenpo].filter(o=>o && typeof o==='object');
  const ids = new Set(existing.map(o => o.id)), stores = new Set(existing.filter(o => !(o.end < batch.reviewedOn)).map(storeKey)); // una ficha ya terminada no impide cargar la del mes siguiente
  const extra = [];
  for (const o of batch.entries) {
    if (!o || !/^mob70-[a-z0-9-]+$/.test(o.id) || ids.has(o.id) || stores.has(storeKey(o)) ||
      o.manual696 !== true || o.checked !== batch.reviewedOn ||
      !Array.isArray(o.evidence) || !o.evidence.includes(o.url) || !o.evidence.every(core.safeURL) ||
      !Array.isArray(o.days) || !o.days.length || !o.days.every(d => Number.isInteger(d) && d >= 0 && d <= 6) ||
      !Array.isArray(o.channels) || !o.channels.length || !o.channels.every(c => ['presencial','online'].includes(c)) ||
      !core.eligible(o,batch.reviewedOn)) continue;
    extra.push(o); ids.add(o.id); stores.add(storeKey(o));
  }
  return {...snapshot, base:[...snapshot.base,...extra]};
}
const bankChile = require('./bank-chile-core');
const cencosud = require('./cencosud-core');
module.exports = {withMobileOffers, dataset:cencosud.attach(bankChile.attach([additions,januaryAdditions,essentialsAdditions,rutpayAdditions,cencosudAdditions,january2027Additions].reduce((data,batch)=>withMobileOffers(data,batch),generated),require('./bank-chile.json'),core),require('./cencosud.json'),core)};
