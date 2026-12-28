'use strict';
// Convierte las páginas públicas de beneficios de Tarjeta Cencosud Scotiabank en fichas de SaleGo.
// Toda ficha necesita fecha, porcentaje y tope tal como están escritos en sus condiciones. Lo que no calza se descarta y se informa.
const renewal=require('./renewal-core');
const {norm,plain,days}=require('./bank-chile-core');
const BASE='https://www.tarjetacencosud.cl/publico/beneficios/landing/',HOME=BASE+'inicio',ROUTE=BASE+'la-ruta-del-sabor';
const BANK='Cencosud',MC='Crédito Mastercard Cencosud Scotiabank',ANY='Crédito Cencosud Scotiabank',BLACK='Crédito Mastercard Black Cencosud Scotiabank';
const MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],MONTH='('+MONTHS.join('|')+')';
const pad=n=>String(n).padStart(2,'0'),last=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const iso=(y,month,d)=>{const m=MONTHS.indexOf(month)+1,v=y+'-'+pad(m)+'-'+pad(d);return m&&d>=1&&d<=last(y,m)?v:''};
const key=v=>norm(v).replace(/\brestaurante?s?\b/g,'').replace(/[^a-z0-9]/g,'');
// Vigencia escrita al comienzo de las condiciones. Sin año escrito no hay fecha.
function period(text){
 const t=norm(text).slice(0,420);if(!/valid[ao]s?\b/.test(t))return null;
 let m=t.match(new RegExp('(?:del?|desde(?: el)?) (\\d{1,2})(?: de '+MONTH+')?(?: del? (20\\d\\d))? (?:al|hasta el) (\\d{1,2}) de '+MONTH+' (?:del? )?(20\\d\\d)'));
 if(m){const start=iso(m[3]||m[6],m[2]||m[5],+m[1]),end=iso(m[6],m[5],+m[4]);return start&&end&&start<=end?{start,end}:null}
 m=t.match(new RegExp('hasta (?:el )?(\\d{1,2}) de '+MONTH+' (?:del? )?(20\\d\\d)'));if(m){const end=iso(m[3],m[2],+m[1]);return end?{start:'',end}:null}
 m=t.match(new RegExp('hasta '+MONTH+' (?:del? )?(20\\d\\d)'));if(m)return {start:'',end:iso(m[2],m[1],last(+m[2],MONTHS.indexOf(m[1])+1))};
 m=t.match(new RegExp('(?:\\bde|\\bdel|\\bdurante) (?:el )?(?:mes de )?'+MONTH+' (?:del? )?(20\\d\\d)'));if(m)return {start:iso(m[2],m[1],1),end:iso(m[2],m[1],last(+m[2],MONTHS.indexOf(m[1])+1))};
 m=t.match(/todos los \w+ del? (20\d\d)\b/);return m?{start:m[1]+'-01-01',end:m[1]+'-12-31'}:null;
}
// Días escritos junto a «válida»: en el sitio, «todos los días miércoles» quiere decir solo los miércoles.
const DAY='(?:lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)';
const cut=new RegExp('hasta.*$|(?:\\d{1,2} )?de '+MONTH+'.*$');
function weekdays(legal,title=''){
 const q=norm(legal).replace(new RegExp('todos los dias (?='+DAY+')','g'),'los dias '),first=days(q.slice(0,130).replace(cut,''));if(first)return first;
 const near=q.match(new RegExp('valid[ao]s? (?:todos )?(?:los )?(?:dias )?(?:de )?('+DAY+'(?:(?:,| y| a) ?'+DAY+')*)'));
 return near?days(near[1]):days(norm(title).replace(new RegExp('todos los dias (?='+DAY+')','g'),'los dias '));
}
// Letras de diferencia entre dos nombres: el sitio escribe «Kuntsmann» y «Kunstmann».
function apart(a,b){let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next}return row[b.length]}
const alike=(a,b)=>a===b||a.startsWith(b)&&b.length>=5||b.startsWith(a)&&a.length>=5||apart(a,b)<=Math.min(3,Math.floor(b.length/4));
const amounts=v=>[...String(v).matchAll(/\$ ?(\d[\d.]*)/g)].map(m=>m[1].replace(/\D/g,''));
const percents=v=>[...new Set([...norm(v).matchAll(/(\d{1,2}) ?%/g)].map(m=>+m[1]))];
const caps=v=>[...new Set([...norm(v).matchAll(/tope[^$.%]{0,60}\$ ?(\d[\d.]*)/g)].map(m=>m[1].replace(/\D/g,'')))];
// El texto llega por partes dentro de la página; algunas condiciones están aparte y se citan como «$1b».
function stream(html){
 const out=[];
 for(const m of String(html).matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)){const p=m[1].match(/__next_f\.push\((\[[\s\S]*\])\)/);if(p)try{const v=JSON.parse(p[1]);if(typeof v[1]==='string')out.push(v[1])}catch{}}
 return out.join('');
}
function array(text,from){let depth=0,quoted=false;for(let i=from;i<text.length;i++){const c=text[i];if(quoted){if(c==='\\')i++;else if(c==='"')quoted=false}else if(c==='"')quoted=true;else if(c==='['||c==='{')depth++;else if((c===']'||c==='}')&&--depth===0)return text.slice(from,i+1)}return ''}
function benefits(html){
 const text=stream(html),at=text.indexOf('"benefits":[');if(at<0)throw Error('La lista cambió de formato');
 let list;try{list=JSON.parse(array(text,at+11))}catch{throw Error('La lista cambió de formato')}
 const quoted=v=>{const id=/^\$([0-9a-f]{1,4})$/.exec(String(v??''))?.[1];if(!id)return String(v??'');const m=new RegExp('(?:^|[\\n>])'+id+':T([0-9a-f]+),').exec(text);if(!m)return '';return Buffer.from(text.slice(m.index+m[0].length)).subarray(0,parseInt(m[1],16)).toString('utf8')};
 return list.filter(o=>o&&typeof o==='object'&&o.is_active!==false).map(o=>({title:plain(o.title),detail:plain(quoted(o.short_description))+' '+plain(quoted(o.long_description)),legal:plain(quoted(o.legal_text)),categories:Array.isArray(o.categories)?o.categories:[],slug:/\/beneficios\/landing\/([a-z0-9-]+)\/?$/.exec(String(o.url||''))?.[1]||''}));
}
function finish(offer,when,today){
 const start=when.start>today?when.start:today,o={...offer,bank:BANK,start,end:when.end,checked:today,reward_kind:'direct',manual696:true,...(start>today?{commercial_start:start}:{})};
 delete o.commercial_start_verified;delete o.dates;delete o.evidence;
 if(!o.days){o.day_unknown59=true;return o}
 const near=renewal.calendar(o,today);return near.length?{...o,dates:near,...(start>today?{}:{commercial_start:null})}:o;
}
const sentences=v=>String(v).match(/[^.]+(?:\.(?!\s|$)[^.]*)*\.?/g)?.map(x=>x.trim()).filter(Boolean)||[];
// Ficha ya revisada a mano: se reutiliza su redacción solo si las condiciones nuevas dicen lo mismo.
function renew(hand,item,today){
 const no=reason=>({ok:false,reason}),all=item.title+' '+item.detail+' '+item.legal,when=period(item.legal);
 if(!when)return no('sin fecha de término escrita');if(when.end<today)return no('terminada');
 const pct=percents(hand.discount)[0],money=amounts(hand.discount);
 if(pct?!percents(item.legal).includes(pct)&&!percents(item.title).includes(pct):!money.length||!money.every(v=>amounts(all).includes(v)))return no('cambió el descuento');
 const cap=caps(hand.terms),now=caps(item.legal);
 if(cap.length?!cap.every(v=>now.includes(v)):now.length>0&&!/sin tope/i.test(hand.terms))return no('cambió el tope');
 if(/sin tope/i.test(hand.terms)&&!/sin tope/.test(norm(all)))return no('cambió el tope');
 const written=weekdays(item.legal,item.title),same=written&&written.join()===hand.days.join();
 if(written&&!same)return no('cambiaron los días');
 if(!written&&hand.days.length<7)return no('no repite los días');
 const code=hand.coupon_code&&norm(all).includes(norm(hand.coupon_code))?hand.coupon_code:'';
 const terms=sentences(hand.terms).filter(s=>amounts(s).every(v=>amounts(all).includes(v))&&!(!code&&hand.coupon_code&&/c[oó]digo|cup[oó]n/i.test(s))).join(' ')+(!code&&hand.coupon_code?' Puede pedir un código: revísalo en la ficha oficial.':'');
 const o={...hand,terms};if(code)o.coupon_code=code;else delete o.coupon_code;
 return {ok:true,offer:finish(o,when,today)};
}
const CATEGORY=[['comida','Gastronomía'],['salud','Salud'],['viajes','Viajes'],['educacion','Educación']];
function fresh(item,today,known=''){
 const no=reason=>({ok:false,reason}),t=norm(item.title),head=t.match(/(hasta )?(\d{1,2}) ?%/);
 if(!item.slug||/cuotas/.test(t)||item.categories.some(c=>['donaciones','beneficio-usabilidad'].includes(c)))return no('no es un descuento directo');
 if(!head||percents(t).length!==1)return no('no es un porcentaje único');
 const when=period(item.legal);if(!when)return no('sin fecha de término escrita');if(when.end<today)return no('terminada');
 if(!percents(item.legal).includes(+head[2]))return no('porcentaje no confirmado en las condiciones');
 const name=known||(item.title.match(/%[^%]*?\b(?:en|para)\s+(.{3,70})$/i)?.[1]||'').replace(/\s+(?:todos?\s+(?:los|el)\b|con (?:tu )?tarjeta\b).*$/i,'').replace(/[.!¡]+$/,'').trim();
 if(!name||!known&&/^(restaurantes?|entradas|tus?|comida)\b/i.test(name))return no('sin nombre claro');
 const q=norm(item.legal),cap=caps(item.legal);if(cap.length>1)return no('más de un tope');
 const online=/online|sitio web|pagina web|\bapp\b|\.cl\b|\.com\b/.test(q),store=/presencial|en caja|sucursal|en tiendas/.test(q),black=/scotiabank (?:mastercard )?black/.test(q);
 const week=weekdays(item.legal,item.title);
 const terms=[online&&store?'Presencial y online.':online?'Online.':store?'Presencial.':'',cap.length?'Tope $'+Number(cap[0]).toLocaleString('es-CL')+'.':/sin tope/.test(q)?'Sin tope.':'Tope no informado.',
  /primeros (?:6|seis) digitos|(?:6|seis) primeros digitos/.test(q)?'El código son los 6 primeros dígitos de tu tarjeta.':/codigo|cupon|promocode/.test(q)?'Puede pedir un código: revísalo en la ficha oficial.':'',
  /no acumulable/.test(q)?'No acumulable.':'',/excluye|no incluye|no aplica/.test(q)?'Tiene exclusiones: revísalas en la ficha oficial.':''].filter(Boolean).join(' ');
 const category=CATEGORY.find(([c])=>item.categories.includes(c))?.[1]||'Otros';
 return {ok:true,offer:finish({id:'tcs-'+item.slug,name:name+(black?' — Black':''),category,discount:(head[1]?'Hasta ':'')+head[2]+'%'+(/sobre (?:el )?arancel/.test(t+' '+q)?' sobre arancel':/copago/.test(t+' '+q)?' en copago':''),card:black?BLACK:/mastercard/.test(q)&&!/visa/.test(q)?MC:ANY,terms,url:BASE+item.slug,...(week?{days:week}:{}),...(online||store?{channels:[...(store?['presencial']:[]),...(online?['online']:[])]}:{})},when,today)};
}
// Tarjetas de restaurantes. Los comentarios HTML guardan promociones antiguas y no se leen.
function restaurants(html){
 const text=plain(String(html).replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi,' ')),parts=text.split(/Condiciones legales/i),out=[];
 for(let i=1;i<parts.length;i++){
  const legal=parts[i].trim(),head=parts[i-1].match(/([^.:]{2,60}?)\s+(\d{1,2}) ?% Dcto\.?\s+([^.%]{3,140})$/i);
  if(!/^Promoci[oó]n v[aá]lida/i.test(legal))continue;
  if(!head){out.push({ok:false,name:'Restaurante '+i,reason:'no se reconoció la tarjeta'});continue}
  // La cabecera de la sección queda pegada al primer nombre: se usa el nombre que repiten las condiciones para cortarla.
  const quoted=legal.match(/restaurantes?\s+["“”«]([^"“”»]{2,60})["“”»]/i)?.[1].trim()||'';
  const words=head[1].replace(/^.*\bScotiabank Black\s+/,'').trim().split(' '),tails=words.map((_,n)=>words.slice(n).join(' ')),want=key(quoted);
  const name=tails.find(t=>key(t)===want)||tails.filter(t=>want&&key(t)&&alike(key(t),want)).sort((a,b)=>apart(key(a),want)-apart(key(b),want))[0]||'';
  const rest=head[3].trim(),m=rest.match(/\s*\b(?:de\s+)?(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?|todos los d[ií]as)\b/i);
  const place=(m?rest.slice(0,m.index):rest).replace(/[\s,-]+$/,'').trim(),week=m?days(rest.slice(m.index).replace(/en cualquier horario/i,'')):null,when=period(legal);
  const said=weekdays(legal),pct=+head[2],cap=caps(legal),q=norm(legal);
  const hours=q.slice(0,200).match(/entre las (\d{1,2}):(\d\d) y (?:las )?(\d{1,2}):(\d\d)/),after=q.slice(0,420).match(/desde las (\d{1,2}):(\d\d)/);
  const bad=!name?'el nombre no coincide con sus condiciones':!when?'sin fecha de término escrita':!week||!said||week.join()!==said.join()?'los días no coinciden':!percents(legal.slice(0,300)).includes(pct)?'el porcentaje no coincide':cap.length!==1?'tope poco claro':'';
  out.push(bad?{ok:false,name:name||quoted||words.join(' '),reason:bad}:{ok:true,name,place,pct,week,when,cap:cap[0],black:/scotiabank mastercard black/.test(q.slice(0,420)),hours:hours?{start:pad(hours[1])+':'+hours[2],end:pad(hours[3])+':'+hours[4]}:null,after:!hours&&after?pad(after[1])+':'+after[2]:''});
 }
 return out;
}
const ALIAS={kuntsmann:'kunstmann'};
const place=v=>v.charAt(0).toUpperCase()+v.slice(1);
function route(cards,hand,today,skip){
 const groups=new Map();
 for(const c of cards){
  if(!c.ok){skip(c.name,c.reason);continue}if(c.when.end<today){skip(c.name,'terminada');continue}
  const base=ALIAS[key(c.name)]||key(c.name),k=[base,c.pct,c.week.join(''),c.when.end,c.when.start,c.cap,c.black,c.hours?.start,c.after,/^santabrasa$/.test(base)&&!/cenco|mirador/i.test(c.place)?c.place:''].join('|');
  const g=groups.get(k)||groups.set(k,{...c,base,places:[]}).get(k);if(!g.places.some(x=>norm(x)===norm(c.place)))g.places.push(c.place);
 }
 const used=new Set();
 return [...groups.values()].map(g=>{
  const old=hand.find(o=>o.url===ROUTE&&!used.has(o.id)&&percents(o.discount)[0]===g.pct&&o.days.join()===g.week.join()&&/— Black$/.test(o.name)===g.black&&(key(o.name.replace(/ — Black$/,''))===g.base||key(o.name.split(' — ')[0])===g.base)&&(!/ — (Viña|Concón)/.test(o.name)||g.places.some(x=>norm(o.name).includes(norm(x)))));
  if(old)used.add(old.id);
  const at=[...new Set(g.places)].map(place),where=at.length>1?at.slice(0,-1).join(', ')+' y '+at.at(-1):at[0];
  const terms=(g.black?'Solo con la tarjeta Black. ':'')+'En '+where+'. Consumo en el local: pide el descuento al pagar. '+(g.hours?'Solo de '+g.hours.start+' a '+g.hours.end+'. ':g.after?'Desde las '+g.after+'. ':'')+'Tope $'+Number(g.cap).toLocaleString('es-CL')+' por cuenta o tarjeta. Tiene exclusiones: revísalas en la ficha oficial.';
  const slug=norm(g.name+' '+(at.length===1?at[0]:'')).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return finish({id:old?.id||'tcs-ruta-'+slug+'-'+g.pct+'-'+g.week.join(''),name:old?.name||g.name+(g.black?' — Black':''),category:'Gastronomía',discount:g.pct+'%',card:g.black?BLACK:MC,terms,url:ROUTE,days:g.week,channels:['presencial'],...(g.hours?{hours:[g.hours]}:{})},g.when,today);
 });
}
function build(home,routeHtml,hand,today){
 const skipped=[],rows=[],skip=(name,reason)=>skipped.push({name,reason}),list=benefits(home),known=new Map(hand.filter(o=>o.url!==ROUTE).map(o=>[o.url.slice(BASE.length),o]));
 for(const item of list){
  if(!item.slug||item.slug==='la-ruta-del-sabor')continue;
  const old=known.get(item.slug);let r;
  // Rappi y PedidosYa cambian de código cada semana: se revisan a mano.
  if(['rappi','pedidos-ya'].includes(item.slug))r={ok:false,reason:'usa códigos que cambian cada semana'};
  else{
   r=old&&!/cuotas/.test(norm(item.title))?renew(old,item,today):fresh(item,today);
   // Si cambió, se vuelve a leer desde cero: solo entra si el título y las condiciones dicen lo mismo.
   if(!r.ok&&old&&/^cambi/.test(r.reason)){const again=fresh(item,today,old.name);if(again.ok)r={ok:true,offer:{...again.offer,id:old.id,name:old.name,category:old.category}}}
  }
  if(r.ok){if(!rows.some(o=>o.id===r.offer.id))rows.push(r.offer)}else skip(item.title,r.reason);
 }
 rows.push(...route(restaurants(routeHtml),hand,today,skip));
 const ids=new Set(),soon=new Date(Date.parse(today)+7*864e5).toISOString().slice(0,10);
 return {rows:rows.filter(o=>{if(ids.has(o.id))return false;ids.add(o.id);if(o.days&&!o.dates&&o.start<=today&&o.end<soon){skip(o.name,'ya no le queda un día');return false}return true}),skipped,total:list.length};
}
// Lo leído hoy reemplaza a la ficha revisada a mano con el mismo id, salvo que todavía no empiece y la otra siga vigente.
function attach(data,file,core,today=core.day()){
 if(!file||!Array.isArray(file.entries)||!file.entries.length||!/^\d{4}-\d\d-\d\d$/.test(file.reviewedOn))return data;
 const good=file.entries.filter(o=>o&&/^(tcs|mob70-cencosud)-[a-z0-9-]+$/.test(o.id)&&o.bank===BANK&&typeof o.url==='string'&&o.url.startsWith(BASE)&&o.checked===file.reviewedOn&&core.eligible(o,o.start>o.checked?o.start:o.checked));
 const live=new Map(data.base.filter(o=>o.bank===BANK).map(o=>[o.id,o])),take=good.filter(o=>{const old=live.get(o.id);return !old||!core.eligible(old,today)||o.checked>=old.checked&&o.start<=today}),ids=new Set(take.map(o=>o.id));
 return take.length?{...data,base:[...data.base.filter(o=>!ids.has(o.id)),...take]}:data;
}
module.exports={BASE,HOME,ROUTE,period,benefits,renew,fresh,restaurants,route,build,attach};
