const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const web=require('../scripts/build-legal.cjs');
const legal=require('../src/salego/legal-core');
test('MX-53 las páginas públicas usan los textos de la app y avisan si son borrador',()=>{
 const dir=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'legal-')),'x');
 assert.deepEqual(web.build(dir),['privacidad','terminos','comercios','ayuda']);
 const read=n=>fs.readFileSync(path.join(dir,n,'index.html'),'utf8');
 for(const [name,doc] of [['privacidad','privacy'],['terminos','terms'],['comercios','merchants']])for(const [title] of legal.DOCS[doc].sections)assert.ok(read(name).includes(title));
 for(const n of ['privacidad','ayuda']){const h=read(n);assert.equal(h.includes('Borrador.'),!legal.ready);assert.ok(!/<script|https?:/.test(h));
  for(const [,to] of h.matchAll(/href="\.\.\/([a-z]+)\/"/g))assert.ok(fs.existsSync(path.join(dir,to,'index.html')));
  assert.equal((h.match(/<ul>/g)||[]).length,(h.match(/<\/ul>/g)||[]).length)}
});
test('MX-53 la versión final se bloquea si falta un dato y se escapa el contenido',()=>{
 const section=[['','Hola <b>']],good={ready:true,FECHA:'1 de enero',VERSION:'1.0',CONTACT:'ayuda@ejemplo.com',DOCS:Object.fromEntries(['privacy','terms','merchants'].map(k=>[k,{title:k,sections:section}]))};
 assert.deepEqual(web.missing(good),[]);
 assert.equal(web.missing({...good,ready:false,CONTACT:'[pendiente]'}).length,2);
 const all=web.pages(good),html=web.render(all[0],all,good);
 assert.ok(html.includes('Hola &lt;b&gt;')&&!html.includes('noindex')&&html.includes('1 de enero'));
});
