const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const site = path.join(root, 'site');
const target = path.join(root, 'mobile/src/salego/generated');
const read = file => fs.readFileSync(path.join(site, file), 'utf8');
const rows = file => {
  const data = JSON.parse(read(file));
  if (!Array.isArray(data)) throw Error('Catálogo inválido: '+file);
  return data;
};
const base = rows('ofertas.json');
if (!base.length) throw Error('Catálogo vacío');
const itau = rows('itau_expansion.json');
const tenpo = rows('tenpo_59.json');
const locales = rows('locales.json');
const html = read('index.html');
function map(name, inherited = {}) {
  const start = html.indexOf('const '+name+'=new Map([');
  if (start < 0) throw Error('No se encontró '+name+' en la web');
  const end = html.indexOf(']);', start);
  if (end < 0) throw Error('Mapa incompleto: '+name);
  const body = html.slice(start, end);
  const result = {};
  for (const m of body.matchAll(/\['([^']+)',\s*'(?<uri>data:image\/[^']+)'\]/g)) result[m[1]] = m.groups.uri;
  for (const m of body.matchAll(/\['([^']+)',\s*walletLogos\.get\('([^']+)'\)\]/g)) if(inherited[m[2]]) result[m[1]] = inherited[m[2]];
  return result;
}
const logos = map('walletLogos');
const icons = {...logos, ...map('bankIcons', logos)};
for (const name of ['Banco de Chile','Bci','BancoEstado','Tenpo','MACHBANK']) if(!icons[name]) throw Error('Falta logo original: '+name);
const banks = Object.fromEntries(Object.entries(icons).map(([name,uri]) => [name, uri.startsWith('data:image/svg+xml;base64,') ? {svg:Buffer.from(uri.split(',')[1],'base64').toString('utf8').replace(/^[\s\S]*?(?=<svg\b)/,'')} : {uri}]));
const branding = {dark:read('brand/logo_oscuro.svg'),light:read('brand/logo_claro.svg'),banks};
const lifecycle = read('lifecycle696.js');
const build = JSON.parse(read('version.json')).build;
fs.mkdirSync(target,{recursive:true});
for (const [file,value] of Object.entries({'catalog.json':{base,itau,tenpo,locales,build,hash:crypto.createHash('sha256').update(read('ofertas.json')).digest('hex')},'brand.json':branding})) {
  fs.writeFileSync(path.join(target,file), JSON.stringify(value));
}
fs.writeFileSync(path.join(target,'lifecycle696.js'), lifecycle);
console.log('SaleGo web '+build+' → móvil: '+base.length+' registros base, '+itau.length+' Itaú, '+tenpo.length+' Tenpo y '+Object.keys(banks).length+' logos.');
