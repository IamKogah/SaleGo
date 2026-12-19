/* Statement parsing stays in the browser. No account numbers or original files are retained. */
const Cartola=(()=>{
'use strict';
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const clean=s=>String(s??'').trim();
function day(value){
 if(value instanceof Date&&Number.isFinite(+value))return value.toISOString().slice(0,10);
 const m=clean(value).match(/^(\d{1,4})[./-](\d{1,2})[./-](\d{2,4})(?:[ T]\d{2}:\d{2}(?::\d{2})?.*)?$/);
 if(!m)return null;
 let [,d,mo,y]=m;
 if(d.length===4)[d,y]=[y,d];
 if(y.length===2)y='20'+y;
 const iso=[y,mo.padStart(2,'0'),d.padStart(2,'0')].join('-');
 return /^20\d\d-\d\d-\d\d$/.test(iso)&&Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().startsWith(iso)?iso:null;
}
function pesos(raw){
 if(typeof raw==='number')return Number.isSafeInteger(raw)&&Math.abs(raw)<=1e9?raw:null;
 let s=clean(raw).replace(/CLP|\s|\$/gi,'').replace(/−/g,'-');
 if(!s||s==='-')return 0;
 if(/^\(.+\)$/.test(s))s='-'+s.slice(1,-1);
 if(/^\d[\d.,]*-$/.test(s))s='-'+s.slice(0,-1);
 if(!/^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,0{1,2})?$/.test(s)&&
    !/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.0{1,2})?$/.test(s))return null;
 return pesos(Number(s.replace(/[.,]0{1,2}$/,'').replace(/[.,]/g,'')));
}
function category(name){
 const s=normalize(name);
 for(const [re,tag] of [
  [/\b(jumbo|lider|unimarc|tottus|santa isabel|supermercado|supermercados|acuenta|mayorista|alvi)\b/,'Súper'],
  [/\b(farmacia|farmacias|cruz verde|salcobrand|ahumada|dr simi)\b/,'Farmacias'],
  [/\b(copec|shell|petrobras|bencina|combustible)\b/,'Combustible'],
  [/\b(uber eats|pedidosya|rappi|delivery)\b/,'Delivery'],
  [/\b(uber|cabify|metro|bip|didi|transporte|taxi)\b/,'Transporte'],
  [/\b(cafe|restaurant|restaurante|pizza|bar|sushi|mcdonalds|starbucks|burger|comida)\b/,'Gastronomía'],
  [/\b(clinica|hospital|laboratorio|medico)\b/,'Salud'],
  [/\b(cine|cinemark|cinepolis|teatro)\b/,'Panoramas'],
  [/\b(arriendo|agua|enel|gas|luz|internet)\b/,'Hogar'],
  [/\b(falabella|paris|ripley|mercado libre)\b/,'Compras']
 ])if(re.test(s))return tag;
 return 'Otros';
}
function columns(row){
 const names=row.map(normalize);
 const find=re=>names.findIndex(s=>re.test(s));
 const c={date:find(/^(fecha( de)?( movimiento| operacion| transaccion| contable| valor| compra| y hora| pago| proceso| emision)?|date|transaction date|release date)$/),
 name:find(/^(glosa|descripcion|detalle|concepto|comercio|movimiento|establecimiento|nombre comercio|description|transaction description|external reference)( (del? |de la )?(movimiento|operacion|transaccion))?$/),
 debit:find(/^(monto )?(cargos?|debitos?|giros?|egresos?|retiros?|gastos?|debe|salidas?|compras?|net debit amount)( |$)/),
 credit:find(/^(monto )?(abonos?|creditos?|depositos?|ingresos?|haber|entradas?|net credit amount)( |$)/),
 amount:find(/^(monto|valor|importe|monto clp|monto en pesos|monto operacion|monto del movimiento|monto de la transaccion|monto de la operacion|monto transaccion|monto neto|monto total|amount|transaction amount|net amount)$/),
 type:find(/^(tipo|tipo movimiento|tipo de movimiento|tipo de transaccion|cargo abono|debe haber|transaction type)$/),
 currency:find(/^(moneda|currency|currency id)$/)};
 if(c.name<0&&c.type>=0)c.name=c.type;
 if(c.date<0||c.name<0||(c.amount<0&&(c.debit<0||c.credit<0)))return null;
 return c;
}
function parseCSV(text,sep){
 let rows=[],row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(ch==='"'){
   if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted;
  }else if(!quoted&&(ch===sep||ch==='\n'||ch==='\r')){
   row.push(cell);cell='';
   if(ch!==sep){rows.push(row);row=[];if(ch==='\r'&&text[i+1]==='\n')i++}
   if(rows.length>5000||row.length>150)throw Error('Archivo demasiado grande. Exporta solo un mes.');
  }else cell+=ch;
 }
 if(quoted)throw Error('El CSV tiene comillas sin cerrar.');
 if(row.length||cell)rows.push([...row,cell]);
 return rows;
}
function csv(text){
 for(const sep of [';',',','\t','|']){
  const rows=parseCSV(text,sep);
  if(rows.slice(0,80).some(columns))return rows;
 }
 throw Error('No se reconocen las columnas. Usa Fecha, Descripción y Monto, o Cargo y Abono.');
}
const transfer=/\b(transferencia|transferencias|traspaso|transf|tef|transfer|entre cuentas|pago tarjeta|pago de tarjeta|pago tc)\b/;
function parse(rows,now){
 let c,skipped=0;
 const items=[];
 for(const r of rows){
  if(!Array.isArray(r)||!r.some(v=>clean(v)))continue;
  const header=columns(r);
  if(header){
   if(r.some(v=>/\b(usd|eur|dolares|uf)\b/.test(normalize(v))))throw Error('Solo se aceptan cartolas en pesos chilenos.');
   c=header;continue;
  }
  if(!c)continue;
  const date=day(r[c.date]),name=clean(r[c.name]).replace(/\s+/g,' ').replace(/\d{7,}/g,'•••').slice(0,100);
  const type=normalize(r[c.type]),currency=normalize(r[c.currency]);
  let value=null,uncertain=false;
  if(c.debit>=0&&c.credit>=0){
   const d=pesos(r[c.debit]),a=pesos(r[c.credit]);
   if(d!==null&&a!==null&&Boolean(d)!==Boolean(a)&&a>=0)value=a||-Math.abs(d);
  }else{
   value=pesos(r[c.amount]);
   if(value&&/^(cargo|debito|egreso|giro|compra|retiro|debe|d|pago|salida)\b/.test(type))value=-Math.abs(value);
   else if(value>0&&!/^(sueldo|remuneracion|abono sueldo|pago sueldo|pago de remuneraciones)\b/.test(normalize(name))&&!/^(abono|credito|ingreso|deposito|haber|entrada|sueldo)\b/.test(type))uncertain=true;
  }
  if(!date||date>now||!name||!value||(currency&&!['clp','peso','pesos','pesos chilenos'].includes(currency))||/^(saldo|total|totales|subtotal)\b/.test(normalize(name))){skipped++;continue}
  if(items.length>=500)throw Error('Máximo 500 movimientos por cartola. Divide el archivo.');
  items.push({date,name,category:category(name),amount:Math.abs(value),kind:value<0?'expense':'income',uncertain,
   transfer:transfer.test(normalize(name+' '+type))});
 }
 if(!items.length)throw Error('No hay movimientos válidos. Revisa las fechas completas, las columnas y los montos en CLP.');
 return {items,skipped};
}
function review(items,db,pdf=false){
 const existing=new Set(),seen=new Set();
 const key=(date,amount,kind)=>[date,amount,kind].join('|');
 for(const x of db.entries)if(!x.deletedAt)existing.add(key(x.date,x.paid,'expense'));
 for(const x of db.incomes||[])if(!x.deletedAt)existing.add(key(x.date,x.amount,'income'));
 return items.map(x=>{
  const k=key(x.date,x.amount,x.kind),within=x.ordinal?k+'|'+x.ordinal:k;
  const duplicate=existing.has(k)||seen.has(within);
  seen.add(within);
  const internal=x.transfer&&(/entre cuentas|cuenta propia|traspaso propio|transferencia propia/.test(normalize(x.name))||
   items.some(y=>y.transfer&&y.date===x.date&&y.kind!==x.kind&&y.amount===x.amount));
  const reason=duplicate?'Posible duplicado':x.refund?'Devolución, revisa antes de incluir':internal?'Posible transferencia propia':x.transfer?'Confirma si es un traspaso propio':x.uncertain?'Confirma el tipo de movimiento':pdf?'Revisa la lectura del PDF':'';
  return {...x,duplicate,reason,include:!reason};
 });
}
function validateExcel(buffer){
 const data=new DataView(buffer);
 let i=buffer.byteLength-22;
 for(;i>=Math.max(0,buffer.byteLength-65557)&&data.getUint32(i,true)!==0x06054b50;i--);
 if(i<0||data.getUint32(i,true)!==0x06054b50)throw Error('Se necesita un libro XLSX sin contraseña.');
 let pos=data.getUint32(i+16,true),total=0;
 const count=data.getUint16(i+10,true);
 if(count>500)throw Error('Demasiadas hojas o recursos en el libro.');
 for(let j=0;j<count;j++){
  if(data.getUint32(pos,true)!==0x02014b50)throw Error('Libro dañado.');
  total+=data.getUint32(pos+24,true);
  if(total>20000000)throw Error('El Excel es demasiado grande. Exporta solo los movimientos a CSV.');
  pos+=46+data.getUint16(pos+28,true)+data.getUint16(pos+30,true)+data.getUint16(pos+32,true);
 }
}
// Mercado Pago Chile uses left-aligned column anchors. Do not rely on page size
// or the presence of a merchant. Its running summary is independent of the rows.
function mercadoPagoPage(words){
 const fields=['fecha de acreditacion','tipo de movimiento','tipo de transaccion','id de transaccion','moneda','monto de transaccion','otros conceptos','nombre del comercio'];
 const anchors=fields.map(f=>words.find(w=>normalize(w.s)===f));
 if(!anchors[0]||!anchors[5])return null;
 if(anchors.some((a,i)=>!a||Math.abs(a.y-anchors[0].y)>3||(i&&a.x<=anchors[i-1].x)))
  throw Error('No se reconocen todas las columnas de Mercado Pago. Prueba con el CSV.');
 const summary=['balance inicial','depositos','debitos','balance final'].map(label=>{
  const h=words.find(w=>w.y>anchors[0].y&&normalize(w.s)===label);
  if(!h)return null;
  const cell=words.find(w=>w.y<h.y&&w.y>anchors[0].y&&Math.abs(w.x-h.x)<3&&pesos(w.s)!==null);
  return cell?pesos(cell.s):null;
 });
 const rows=[];
 for(const line of linesOf(words)){
  if(line[0].y>=anchors[0].y-3)continue;
  const cells=fields.map(()=>'');
  for(const w of line){
   const i=anchors.findLastIndex(a=>w.x>=a.x-3);
   if(i>=0)cells[i]=(cells[i]+' '+w.s).trim();
  }
  const [stamp,direction,description,reference,currency,amount,other,merchant]=cells;
  if(!day(stamp)&&!/^CLP$/i.test(currency)&&!/^(cargo|abono)$/i.test(direction))continue;
  const value=pesos(amount),type=normalize(direction);
  if(!day(stamp)||!description||normalize(currency)!=='clp'||!value||
     (type!=='abono'&&type!=='cargo')||(type==='abono')!==(value>0)||pesos(other)!==0)
   throw Error('No se pudo verificar un movimiento de Mercado Pago. Revisa la moneda y los montos o usa el CSV.');
  rows.push({stamp,description,merchant,reference,value});
 }
 return {rows,summary:summary.every(Number.isSafeInteger)?summary:null};
}
function mercadoPagoStatement(pages,now){
 if(pages.some(p=>!p))throw Error('No se pudieron leer todas las páginas de Mercado Pago. Usa el PDF completo o CSV.');
 const movements=pages.flatMap(p=>p.rows);
 if(!movements.length||movements.length>500)throw Error('Se necesitan entre 1 y 500 movimientos de Mercado Pago.');
 let credit=0,debit=0;
 const ids=new Map();
 const items=movements.map(({stamp,description,merchant,reference,value})=>{
  const date=day(stamp);
  if(!date||date>now)throw Error('La cartola contiene fechas no válidas o futuras.');
  const label=normalize(description);
  const name=(merchant?description+' · '+merchant:description).replace(/\d{7,}/g,'•••').slice(0,100);
  if(value>0)credit+=value;else debit-=value;
  // Some fees and refunds share the original payment ID. Keep only a temporary
  // ordinal in memory, never write the bank reference to the savings ledger.
  const identity=reference+'|'+label+'|'+value;
  if(!ids.has(identity))ids.set(identity,ids.size+1);
  return {date,name,category:category(merchant||description),kind:value>0?'income':'expense',amount:Math.abs(value),
   transfer:transfer.test(label)||label==='ingreso del dinero',refund:label.startsWith('devolucion'),
   ordinal:reference?ids.get(identity):null};
 });
 const summary=pages[0].summary;
 if(summary&&(summary[1]!==credit||Math.abs(summary[2])!==debit||summary[0]+credit-debit!==summary[3]))
  throw Error('Los totales no coinciden con el resumen de Mercado Pago. Revisa que el PDF esté completo o usa CSV.');
 return {items,skipped:0,mercadoPago:{verified:!!summary,credit,debit}};
}

function linesOf(words){
 const lines=[];
 for(const w of words){
  if(!lines.length||Math.abs(lines.at(-1)[0].y-w.y)>2.5)lines.push([]);
  lines.at(-1).push(w);
 }
 return lines.map(line=>line.sort((a,b)=>a.x-b.x));
}
function pdfRows(words){
 let heads;
 const rows=[];
 for(const line of linesOf(words)){
  const cells=[];
  for(const w of line){
   const prev=cells.at(-1);
   if(prev&&w.x-prev.end<5){prev.s+=' '+w.s;prev.end=w.x+w.width}
   else cells.push({...w,end:w.x+w.width});
  }
  const labels=cells.map(w=>w.s);
  if(columns(labels)){heads=cells;rows.push(labels);continue}
  if(!heads)continue;
  const row=heads.map(()=>'');
  for(const w of cells){
   let best=0,dist=Infinity;
   for(const [i,h] of heads.entries()){
    const d=Math.min(Math.abs(w.x-h.x),Math.abs(w.end-h.end));
    if(d<dist){dist=d;best=i}
   }
   row[best]=(row[best]+' '+w.s).trim();
  }
  rows.push(row);
 }
 return rows;
}
async function pdf(buffer,password,now){
 await import('./vendor/cartola/pdf.worker.min.mjs');
 const lib=await import('./vendor/cartola/pdf.min.mjs');
 const task=lib.getDocument({data:new Uint8Array(buffer),password,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,useWasm:false,enableXfa:false});
 try{
  const doc=await task.promise;
  if(doc.numPages>30)throw Error('Máximo 30 páginas por PDF.');
  const rows=[],pages=[];
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i);
   const text=await page.getTextContent();
   const words=text.items.filter(w=>clean(w.str)).map(w=>({x:w.transform[4],y:w.transform[5],s:clean(w.str),width:w.width})).sort((a,b)=>b.y-a.y);
   const mp=mercadoPagoPage(words);
   pages.push(mp);
   if(!mp)rows.push(...pdfRows(words));
   page.cleanup();
  }
  if(pages.some(Boolean))return mercadoPagoStatement(pages,now);
  if(!rows.length)throw Error('PDF sin tabla de texto reconocible. Si es una imagen o usa otro diseño, exporta CSV o XLSX.');
  return parse(rows,now);
 }finally{await task.destroy()}
}
async function extract(file,password,now){
 if(!file||!file.size||file.size>5*1024*1024)throw Error('Elige un archivo de hasta 5 MB.');
 const ext=file.name.split('.').pop().toLowerCase(),buffer=await file.arrayBuffer();
 let rows;
 if(ext==='xlsx'){
  validateExcel(buffer);
  const {readSheet}=await import('./vendor/cartola/excel.mjs');
  rows=await readSheet(buffer,1);
 }else if(ext==='pdf')return {...await pdf(buffer,password,now),pdf:true};
 else if(['csv','txt','tsv'].includes(ext)){
  let text;
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(buffer)}
  catch{text=new TextDecoder('windows-1252').decode(buffer)}
  rows=csv(text);
 }else throw Error('Convierte el archivo a XLSX, CSV o PDF con texto.');
 return {...parse(rows,now),pdf:ext==='pdf'};
}
function append(db,items,batchId,now,id){
 const next={...db,entries:[...db.entries],incomes:[...db.incomes]};
 for(const x of items){
  const row={id:id(),createdAt:now,updatedAt:now,date:x.date,name:x.name,batchId,source:'statement'};
  if(x.kind==='income')next.incomes.push({...row,amount:x.amount});
  else next.entries.push({...row,paid:x.amount,amount:0,category:x.category,estimate:null,offerId:null});
 }
 return next;
}
function undo(db,batchId,now){
 const next={...db};
 for(const table of ['entries','incomes'])next[table]=db[table].map(x=>
  x.batchId===batchId&&!x.deletedAt?{id:x.id,createdAt:x.createdAt,updatedAt:now,deletedAt:now}:x);
 return next;
}
return {mercadoPagoPage,mercadoPagoStatement,extract,parse,csv,review,append,undo,pesos,normalize,day,category};
})();
if(typeof module!=='undefined')module.exports=Cartola;
