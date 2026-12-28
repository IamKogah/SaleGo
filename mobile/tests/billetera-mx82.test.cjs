'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const w=require('../src/salego/wallet-core'),d=require('../src/salego/program-data'),logos=require('../src/salego/telecom-logos.json');
test('MX-82 cada compañía tiene su logo, a sangre y centrado',()=>{
 const ids=d.programs.filter(x=>x.kind!=='municipal').map(x=>x.id);assert.deepEqual(Object.keys(logos).sort(),ids.sort());
 for(const id of ids){const l=logos[id];assert.match(l.tone,/^#[0-9A-F]{6}$/i);assert.match(l.icon.bg,/^#[0-9A-F]{6}$/i);
  const n=l.icon.p.flatMap(([,p])=>p.match(/-?[\d.]+/g).map(Number)),x=n.filter((_,i)=>!(i%2)),y=n.filter((_,i)=>i%2);
  for(const v of [x,y]){assert.ok(Math.min(...v)>5&&Math.max(...v)<95,id);assert.ok(Math.abs((Math.min(...v)+Math.max(...v))/2-50)<2,id)}}
});
test('MX-82 la muestra junto a la tarjeta varía rubros y no repite',()=>{
 const item=(id,category)=>({id,category}),view={dated:[item('a','Comida'),item('b','Comida')],undated:[item('c','Salud'),item('d','Comida')],datedServices:[],services:[item('e','Hogar')]};
 assert.deepEqual(w.programSample(view,4).map(x=>x.id),['a','c','e','b']);assert.equal(w.programSample(view,99).length,5);assert.deepEqual(w.programSample({dated:[],undated:[],datedServices:[],services:[]},6),[]);
});
