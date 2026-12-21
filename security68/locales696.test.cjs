const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const rows = require('../site/locales.json');
const catalog = ['ofertas','itau_expansion','tenpo_59'].flatMap(file=>require('../site/'+file+'.json'));
const offers = new Map(catalog.map(o=>[o.id,o]));
const html = fs.readFileSync(require.resolve('../site/index.html'),'utf8');
const lib = html.slice(html.indexOf('function nearDistance('),html.indexOf('function nearListRender('));
test('Local addresses bind to a physical offer and use a complete pin or no pin',()=>{
 const seen = new Set();
 for(const l of rows){
  const o = offers.get(l.id);
  assert.equal(o.name.trim(),l.name);
  assert.equal(o.url,l.benefitSource);
  assert.ok(!o.channels?.length||o.channels.includes('presencial'));
  const key=l.id+' '+l.address;
  assert.ok(!seen.has(key),key);
  seen.add(key);
  if(l.lat===null)assert.deepEqual([l.lon,l.geo],[null,null]);
  else assert.ok(l.lat<=-17&&l.lat>=-56&&l.lon<=-66&&l.lon>=-76&&new URL(l.geo).protocol==='https:');
  if(/cruz verde/i.test(l.name)){
   assert.doesNotMatch(l.address,/cerro sombrero|isla de pascua|rapa nui/i);
   if(o.bank==='Coopeuch')assert.doesNotMatch(l.address,/mulch[eé]n/i);
  }
 }
});
test('Group branches, reject mismatches and never calculate distance with null coordinates',()=>{
 const c={offers:catalog,nearLocations:rows,near:{},mine:new Set(),nearPos:null,
  norm:x=>x.trim().toLowerCase(),disputed693:()=>false,planEligible692:()=>true,
  next:()=>true,today:()=>'',last:()=>'',percent:()=>0};
 vm.runInNewContext(lib,c);
 assert.equal(c.nearRows().length,rows.length);
 assert.equal(c.nearGroups(c.nearRows()).length,new Set(rows.map(l=>l.address)).size);
 const point=rows.find(l=>l.lat!==null);
 c.nearPos=point;
 c.near.radius='1';
 const matches=c.nearRows();
 assert.equal(matches[0].km,0);
 assert.ok(matches.every(r=>Number.isFinite(r.km)&&r.km<=1));
 c.near.radius='';
 c.nearLocations=[{...point,name:'Otra marca'},{...point,benefitSource:'https://example.org/'}];
 assert.equal(c.nearRows().length,0);
});

test('Overlapping markers group together until zoom makes space for each branch',()=>{
 const c={};
 vm.runInNewContext(lib,c);
 const points=new Map([0,1,2].map(i=>[i,[{l:{lat:-33,lon:-70+i/100}}]]));
 const cluster=scale=>c.nearClusters(points,{project:([lat,lon])=>({x:lon*scale,y:lat*scale})});
 assert.equal(cluster(1000)[0].items.length,3);
 assert.equal(cluster(10000).length,3);
});
