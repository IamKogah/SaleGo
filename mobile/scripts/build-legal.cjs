'use strict';
// Crea las páginas públicas de privacidad, términos, comercios y ayuda desde los mismos textos de la app.
// Solo escribe mobile/dist-legal; no publica nada. Con --final se detiene si falta un dato.
const fs=require('node:fs');
const path=require('node:path');
const legal=require('../src/salego/legal-core');
const out=path.join(__dirname,'..','dist-legal');
const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const slug=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const help=contact=>[
 ['','Aquí están las respuestas a lo más consultado. Si no encuentras la tuya, escríbenos.'],
 ['Escríbenos',`Correo de ayuda: ${contact}. Cuéntanos qué pasó, en qué pantalla y qué teléfono usas. No envíes claves, números de tarjeta ni cartolas.`],
 ['No me respetaron un descuento','Abre el beneficio y revisa el día, la tarjeta, el tope y las condiciones. Luego toca «Ver fuente oficial». Quien ofrece el descuento es el banco o el comercio, así que el reclamo se hace con ellos. Si la promoción la publicó un comercio en SaleGo, ábrela y toca «Reportar promoción». Si el dato estaba mal en SaleGo, escríbenos y lo corregimos.'],
 ['No veo los descuentos de mi banco','Entra a Billetera y toca «Agregar banco». Solo mostramos descuentos revisados hace poco: si un banco cambia sus condiciones, puede que desaparezcan hasta la próxima revisión.'],
 ['No puedo subir mi cartola','Sirven archivos CSV, Excel (.xlsx) y PDF con texto, en pesos chilenos, de hasta 5 MB. Una foto o un PDF escaneado no funciona. Si el PDF tiene clave, la app te la pide y no la guarda.'],
 ['Cambié de teléfono o borré la app','Tus tarjetas, favoritos, compras y presupuesto se guardan solo en tu teléfono. Si borras la app, se pierden y no podemos recuperarlos.'],
 ['Olvidé mi contraseña','En Mi cuenta, toca «Ya tengo cuenta» y luego «Olvidé mi contraseña». Te llegará un correo para crear una nueva.'],
 ['Eliminar mi cuenta',`En la app: Mi cuenta → Eliminar mi cuenta. Si ya no tienes la app, escribe a ${contact} desde el correo de tu cuenta.`,'Se borran tu acceso, tus canjes y, si tienes una empresa, sus datos y promociones. Lo guardado en tu teléfono se borra al desinstalar la app.'],
 ['Tengo un comercio','En Mi cuenta, elige «Empresas» para registrar tu negocio y enviar una promoción. La revisamos antes de mostrarla.']
];
const pages=(source=legal)=>[
 {slug:'privacidad',label:'Privacidad',title:source.DOCS.privacy.title,sections:source.DOCS.privacy.sections,dated:true},
 {slug:'terminos',label:'Términos',title:source.DOCS.terms.title,sections:source.DOCS.terms.sections,dated:true},
 {slug:'comercios',label:'Comercios',title:source.DOCS.merchants.title,sections:source.DOCS.merchants.sections,dated:true},
 {slug:'ayuda',label:'Ayuda',title:'Ayuda',sections:help(source.CONTACT)}
];
// Las líneas que empiezan con «- » forman una lista.
function body(lines){
 let html='',list=false;
 for(const line of lines){
  const item=line.startsWith('- ');
  if(item!==list){html+=item?'<ul>':'</ul>';list=item}
  html+=item?`<li>${esc(line.slice(2))}</li>`:`<p>${esc(line)}</p>`;
 }
 return html+(list?'</ul>':'');
}
const css=`:root{color-scheme:light dark;--bg:#faf7f1;--card:#fff;--ink:#1d1b18;--soft:#5d574e;--line:#e4dccd;--gold:#7d5710}
@media(prefers-color-scheme:dark){:root{--bg:#161412;--card:#23201d;--ink:#faf6ee;--soft:#c3bbae;--line:#3b362f;--gold:#f0c56b}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.w{max-width:720px;margin:0 auto;padding:24px 20px 64px}.brand{font-size:24px;font-weight:800;letter-spacing:-.5px;color:var(--ink);text-decoration:none}
nav{display:flex;flex-wrap:wrap;gap:6px;margin:18px 0 32px}nav a{padding:11px 11px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);text-decoration:none;font-weight:600;font-size:14px}
nav a[aria-current]{border-color:var(--gold);color:var(--gold)}h1{font-size:34px;line-height:1.15;letter-spacing:-.8px;margin:0 0 6px}h2{font-size:21px;line-height:1.3;margin:34px 0 6px}
p{margin:0 0 12px}ul{margin:0 0 12px;padding-left:22px}li{margin:6px 0}.date{color:var(--soft);font-size:15px;margin-bottom:22px}.draft{border:1px solid var(--gold);border-radius:14px;padding:12px 16px;margin-bottom:26px;background:var(--card)}
a:focus-visible{outline:3px solid var(--gold);outline-offset:2px}`;
function render(page,all,source=legal){
 const draft=!source.ready;
 return `<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(page.title)} · SaleGo</title>${draft?'<meta name="robots" content="noindex">':''}<style>${css}</style></head>
<body><div class="w"><header><a class="brand" href="../ayuda/">SaleGo</a><nav aria-label="Páginas">${all.map(p=>`<a href="../${p.slug}/"${p.slug===page.slug?' aria-current="page"':''}>${esc(p.label)}</a>`).join('')}</nav></header>
<main>${draft?'<p class="draft"><strong>Borrador.</strong> Este texto está en revisión y todavía no se aplica.</p>':''}<h1>${esc(page.title)}</h1>${page.dated&&source.FECHA?`<p class="date">Versión ${esc(source.VERSION)} · ${esc(source.FECHA)}</p>`:''}
${page.sections.map(([title,...lines])=>(title?`<h2 id="${slug(title)}">${esc(title)}</h2>`:'')+body(lines)).join('\n')}
</main></div></body></html>
`;
}
function missing(source=legal){
 const text=JSON.stringify(pages(source));
 return [!source.ready&&'datos del responsable y fecha',text.includes('[pendiente]')&&'textos marcados [pendiente]',/etapa beta/i.test(text)&&'la mención a la etapa beta'].filter(Boolean);
}
function build(dir=out,source=legal){
 const all=pages(source);
 fs.rmSync(dir,{recursive:true,force:true});
 for(const page of all){fs.mkdirSync(path.join(dir,page.slug),{recursive:true});fs.writeFileSync(path.join(dir,page.slug,'index.html'),render(page,all,source))}
 return all.map(p=>p.slug);
}
module.exports={pages,render,build,missing};
if(require.main===module){
 const left=missing();
 if(process.argv.includes('--final')&&left.length){console.error('No se crearon las páginas finales. Falta corregir: '+left.join(', ')+'.');process.exit(1)}
 console.log('Páginas creadas en dist-legal: '+build().join(', ')+(left.length?'. Son un borrador: falta corregir '+left.join(', '):'')+'. Sin publicar.');
}
