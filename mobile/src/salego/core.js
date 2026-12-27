const life = require('./generated/lifecycle696');
const batches = [require('./reviews-2026-12-25.json'), require('./reviews-2026-12-25-b.json'), require('./reviews-2026-12-25-c.json'), require('./reviews-2026-12-25-d.json'), require('./reviews-2026-12-25-e.json'), require('./reviews-2026-12-25-f.json')];
const renewal = require('./renewal-core');
const renewals = require('./renewal-core').publishable(require('./renewals.json').entries,process.env.EXPO_PUBLIC_SALEGO_OPEN==='true');
const norm = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const day = life.today;
const add = (date,n) => new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10);
const weekday = date => new Date(date+'T12:00:00Z').getUTCDay();
const money = value => '$'+Math.round(value).toLocaleString('es-CL');
const excluded = new Set(['chile69-dunkin-dto','chile69-bioparque-buinzoo','itau696-tololo-beach']);
function safeURL(url) { return typeof url==='string' && /^https:\/\/[a-z0-9.-]+(?::443)?(?:[/?#]|$)/i.test(url); }
function validOffer(o) {
  return o && ['id','name','bank','category','discount','card','terms'].every(k=>typeof o[k]==='string'&&o[k].trim()) &&
    safeURL(o.url) && !excluded.has(o.id) && !(o.coupon_group&&o.usage_scope==='customer');
}
// Review evidence is mobile-only. Apply only to the exact previously observed
// record, without mutating the source snapshot or extending campaign validity.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
  return value;
}
const reviewById = new Map(batches.flatMap(batch=>batch.entries.map(r=>[r.id,{...r,checked:batch.reviewedOn}])));
function applyReview(o, today) {
  const r=reviewById.get(o.id), checked=r?.checked;
  if(!r||!life.valid(today)||!life.valid(checked)||checked>today||!life.valid(o.checked)||checked<=o.checked||
     !Array.isArray(r.evidence)||!r.evidence.length||!r.evidence.every(safeURL)||
     JSON.stringify(canonical(o))!==JSON.stringify(canonical(r.expected)))return o;
  const c=r.changes||{};
  if(Object.keys(c).some(k=>!['end','dates','review_note','terms'].includes(k)))return o;
  // Exact-source reviews may append explicit restrictions, never replace or remove prior terms.
  if(c.terms!==undefined&&(typeof c.terms!=='string'||!c.terms.startsWith(o.terms+' ')||!c.terms.slice(o.terms.length).trim()))return o;
  const end=c.end??o.end;
  if(!life.valid(end)||end>o.end||end<checked||end<o.start)return o;
  if(c.dates!==undefined&&(!Array.isArray(o.dates)||!Array.isArray(c.dates)||!c.dates.length||
     c.dates.some(d=>!life.valid(d)||d<checked||d>end||d>add(checked,7)||!o.days?.includes(weekday(d)))))return o;
  // When the commercial start is unknown, start is the observation date, not
  // a claimed campaign start. Move only that placeholder forward, and only
  // after validating a new explicit calendar inside the reviewed window.
  const observedStart = o.commercial_start === null && o.start === o.checked && c.dates !== undefined;
  return {...o,...c,...(observedStart?{start:checked}:{}),checked};
}
const reviewFor = id => reviewById.get(id);
const refresh = (o,today) => renewal.apply(applyReview(o,today),today,renewals);
function merged(data, today=day()) {
  const out = []; const ids = new Set();const urls=new Set();const keys=new Set();
  const key=o=>[o.bank,o.name,o.discount].map(norm).join('|');
  const url=o=>o.url.replace(/\/$/,'');
  function push(o) {out.push(o);ids.add(o.id);urls.add(url(o));keys.add(key(o));}
  for (const o of data.base) if(validOffer(o)&&!ids.has(o.id)) push(refresh(o,today));
  for(const o of [...data.itau,...data.tenpo]) {
    if(!validOffer(o)||ids.has(o.id)||urls.has(url(o))||keys.has(key(o))||o.end<today)continue;
    if(o.bank==='Itaú'&&o.reviewed_precision || o.bank==='Tenpo'&&o.reviewed59&&['fixed_price','coupon','cashback','percent'].includes(o.kind59)) push(refresh(o,today));
  }
  return out;
}
// La capa móvil admite devoluciones con los mismos requisitos que el catálogo web: revisadas y marcadas como tales.
// Se siguen mostrando como devolución y nunca entran a cálculos de descuento.
function classify(o,t) {
  const mobileCashback=o.reward_kind==='cashback'&&/^mob70-[a-z0-9-]+$/.test(o.id)&&o.manual696===true&&o.reviewed_cashback===true;
  return life.classify(mobileCashback?{...o,reward_kind:'direct'}:o,t);
}
function eligible(o,t=day()) {
  if(!validOffer(o)||!life.valid(t)||!life.valid(o.checked)||o.checked>t||Date.parse(t)-Date.parse(o.checked)>7*86400000)return false;
  if(o.required_plan||o.plan_required||o.paid_only===true||o.private===true)return false;
  return ['active','expiring','future'].includes(classify(o,t));
}
function availability(o,t=day()) {
  if(!eligible(o,t))return {label:'Por verificar',today:false};
  if(o.start>t)return {label:'Desde '+o.start.slice(8)+'/'+o.start.slice(5,7),today:false};
  const hasDays=Array.isArray(o.days)&&o.days.length>0&&o.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6);
  const hasDates=Array.isArray(o.dates)&&o.dates.length>0&&o.dates.every(life.valid);
  if(o.day_unknown59||(!hasDays&&!hasDates))return {label:'Confirma día',today:false};
  const applies = date => date>=o.start&&date<=o.end&&(!hasDays||o.days.includes(weekday(date)))&&(!Array.isArray(o.dates)||o.dates.includes(date))&&(!Array.isArray(o.excluded_dates)||!o.excluded_dates.includes(date));
  if(applies(t))return Array.isArray(o.hours)&&o.hours.length?{label:'Horario limitado',today:false}:{label:'Hoy',today:true};
  for(let i=1;i<=7;i++){const next=add(t,i);if(applies(next))return {label:i===1?'Mañana':'Próx. '+next.slice(8)+'/'+next.slice(5,7),today:false};}
  return {label:'Confirma fecha',today:false};
}
function percent(o) {
  if(o.reviewed59||['delivery_percent','variable_percent'].includes(o.discount_kind)||life.rewardKind(o)!=='direct')return null;
  const match=String(o.discount).trim().match(/^(\d+(?:[.,]\d+)?)%$/);
  const value=match?Number(match[1].replace(',','.')):NaN;
  return Number.isFinite(value)&&value>0&&value<=100?value:null;
}
function coupon(o) {
  const value=o.kind59==='fixed_price'&&Number.isFinite(o.price59)?money(o.price59):o.discount.trim();
  const points=value.match(/^(Hasta )?([\d.]+) Tenpesos( por litro)?$/i);
  if(points)return {prefix:points[1]||'',amount:points[2],label:points[3]?'Tenpesos/L':'Tenpesos'};
  const installments=value.match(/^(Hasta )?([0-9 ,yoa]+) cuotas sin interés$/i);
  if(installments)return {prefix:installments[1]||'',amount:installments[2],label:'Cuotas sin interés'};
  const found=value.match(/^(Hasta |Desde )?(\$[\d.]+|\d+(?:[.,]\d+)?%)(?: (.*))?$/i);
  const type=life.rewardKind(o)==='cashback'?'Devolución':o.kind59==='fixed_price'||o.benefit_type==='precio_fijo'?'Precio fijo':'Descuento';
  return found?{prefix:found[1]||'',amount:found[2],label:found[3]&&!/^(de descuento|de devolución|cashback|precio fijo)$/i.test(found[3])?found[3]:type}:{prefix:'',amount:value,label:''};
}
function select(rows, f, t=day()) {
  const tokens=norm(f.q).split(/\s+/).filter(Boolean);
  return rows.filter(o=>eligible(o,t)&&tokens.every(q=>norm([o.name,o.bank,o.category,o.discount,o.card].join(' ')).includes(q))&&
    (!f.bank||o.bank===f.bank)&&(!f.categories?.length||f.categories.includes(o.category))&&
    (!f.mine||f.banks.includes(o.bank))&&(!f.onlyToday||availability(o,t).today)&&
    (!f.ranking||percent(o)!==null)&&(!f.card||norm(o.card).includes(norm(f.card))))
    .sort((a,b)=>f.ranking?percent(b)-percent(a)||a.name.localeCompare(b.name,'es'):Number(availability(b,t).today)-Number(availability(a,t).today));
}
function locations(o, locales) {
  const url=o.url.replace(/\/$/,'');
  return locales.filter(l=> typeof l.benefitSource==='string'&&l.benefitSource.replace(/\/$/,'')===url && typeof l.address==='string'&&l.address.trim());
}
// Tope para mostrar. Si la ficha no trae el dato aparte, se lee de las condiciones solo cuando hay un único monto.
// No se usa para calcular ahorros. Ante dos montos o textos contradictorios devuelve ''.
function capText(o){
 const label=life.capLabel(o);
 if(label)return label.replace(' · período sin confirmar','');
 const text=String(o?.terms||''),none=/\bsin tope\b(?!\s+(?:monetario\s+)?(?:anunciad|informad|indicad|publicad|confirmad))/i.test(text);
 const found=[...text.matchAll(/\btope(?:\s+(?:de|m[aá]ximo|total|mensual|diario|semanal)){0,3}\s*:?\s*\$\s?(\d{1,3}(?:\.\d{3})+|\d{4,7})(?!\d)(\s+(?:por|al)\s+(?:compra|cliente|persona|mesa|boleta|transacci[oó]n|d[ií]a|mes|tarjeta|descuento)\b)?/gi)];
 const amounts=new Set(found.map(m=>m[1].replace(/\./g,'')));
 const others=[...text.matchAll(/(?:m[aá]ximo|l[ií]mite|hasta)\s+(?:de\s+)?\$\s?([\d.]+)/gi)].map(m=>m[1].replace(/\./g,'')).filter(n=>n&&!amounts.has(n));
 if(others.length||(none&&amounts.size))return '';
 if(!amounts.size)return none?'Sin tope':'';
 if(amounts.size>1)return '';
 const amount=Number([...amounts][0]),unit=found.length===1&&found[0][2]?found[0][2].toLowerCase().replace(/\s+/g,' '):'';
 return amount>0?money(amount)+unit:'';
}
// Días en que sirve, en palabras. Si la ficha no los trae claros, lo dice en vez de suponer.
const WEEK=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
function daysText(o,today=day()){
 const listed=Array.isArray(o.days)&&o.days.length>0&&o.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6);
 const dates=Array.isArray(o.dates)&&o.dates.length>0&&o.dates.every(life.valid);
 if(o.day_unknown59||(!listed&&!dates))return 'Confírmalos en la fuente';
 const join=list=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' y '+list[list.length-1];
 const except=Array.isArray(o.excluded_dates)&&o.excluded_dates.length?', con fechas excluidas':'';
 const up=v=>v.charAt(0).toUpperCase()+v.slice(1);
 if(dates){const every=[...new Set(o.dates)].sort(),next=every.filter(d=>d>=today),all=next.length?next:every;
  // Lista larga: se resume por día de la semana solo si calza exacto con toda la vigencia;
  // si no, puede ser solo la ventana que revisamos y no una regla del banco.
  // Las fechas que llenan toda la ventana de siete días solo repiten el día de la semana ya publicado.
  if(listed&&life.valid(o.checked)&&every.join()===renewal.calendar({...o,dates:undefined},o.checked).join())return daysText({days:o.days,excluded_dates:o.excluded_dates});
  if(every.length>4){
   const wd=d=>new Date(d+'T12:00:00Z').getUTCDay(),used=new Set(every.map(wd)),span=[];
   if(life.valid(o.start)&&life.valid(o.end))for(let t=Date.parse(o.start);t<=Date.parse(o.end)&&span.length<800;t+=86400000)span.push(new Date(t).toISOString().slice(0,10));
   const expected=span.filter(d=>used.has(wd(d)));
   if(expected.length===every.length&&expected.every((d,i)=>d===every[i]))return daysText({days:[...used],excluded_dates:o.excluded_dates});
   return 'Confírmalos en la fuente';
  }
  return 'Solo el '+join(all.map(d=>d.slice(8)+'/'+d.slice(5,7)))}
 const days=[...new Set(o.days)].map(d=>d||7).sort((a,b)=>a-b);
 if(days.length===7)return 'Todos los días'+except;
 const run=days.length>2&&days.every((d,i)=>!i||d===days[i-1]+1);
 return up(run?WEEK[days[0]]+' a '+WEEK[days[days.length-1]%7]:join(days.map(d=>WEEK[d%7])))+except;
}
module.exports={daysText,reviewFor,day,eligible,availability,merged,select,coupon,percent,money,norm,safeURL,locations,capLabel:life.capLabel,capText,eventLabels:life.eventLabels};
