// Local demonstration only. Never imported by the Worker. No external payments.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {homedir} from 'node:os';
import {mkdirSync,readFileSync} from 'node:fs';
import {join,extname} from 'node:path';
import {spawn} from 'node:child_process';
import {members} from './memberships.mjs';
import {hashes} from './e11-hashes.mjs';

const keep=process.argv.includes('--guardar');
const folder=join(process.env.LOCALAPPDATA||homedir(),'SaleGo-Demo');
if(keep)mkdirSync(folder,{recursive:true,mode:0o700});
const storage=keep?join(folder,'planes.sqlite'):':memory:';
const db=new DatabaseSync(storage);
db.exec('CREATE TABLE IF NOT EXISTS demo_contracts(id TEXT PRIMARY KEY, payload TEXT NOT NULL)');
db.exec(readFileSync(new URL('./memberships.sql',import.meta.url),'utf8'));
const env={SALEGO_DB:{prepare(query){return {bind(...args){
 const stmt=db.prepare(query);
 return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})};
}}}},MP_ACCESS_TOKEN:'local-only',MP_SUBSCRIPTIONS:'enabled'};
// Persist simulated agreements alongside memberships. Never save payer email or a URL from a previous run.
const contracts={
 set(id,info){
  const saved={...info,back_url:new URL(info.back_url).search};
  db.prepare('INSERT OR REPLACE INTO demo_contracts VALUES(?,?)').run(id,JSON.stringify(saved));
 },
 get(id){
  const row=db.prepare('SELECT payload FROM demo_contracts WHERE id=?').get(id);
  if(!row)return;
  const info=JSON.parse(row.payload);
  info.back_url=env.BETA_ORIGIN+'/'+info.back_url;
  return info;
 }
};
// Intercept every provider request in this standalone process. No network fallback.
globalThis.fetch=async(input,options)=>{
 const url=new URL(input);
 if(url.origin!=='https://api.mercadopago.com')throw Error('Offline');
 if(url.pathname==='/preapproval'&&options.method==='POST'){
  const id=crypto.randomUUID(),body=JSON.parse(options.body);
  const info={id,status:'pending',external_reference:body.external_reference,auto_recurring:body.auto_recurring,
   back_url:body.back_url,init_point:'https://www.mercadopago.cl/subscriptions/checkout?preapproval_id='+id};
  contracts.set(id,info);
  return Response.json(info);
 }
 if(url.pathname==='/authorized_payments/search'){
  const id=url.searchParams.get('preapproval_id'),s=contracts.get(id);
  return Response.json({results:s.paid?[{...s.auto_recurring,preapproval_id:id,debit_date:s.paid,status:'processed',payment:{id:1,status:'approved'}}]:[]});
 }
 const s=contracts.get(url.pathname.split('/').pop());
 if(!s)return new Response(null,{status:404});
 if(options.method==='PUT'){s.status='cancelled';contracts.set(s.id,s)}
 return Response.json(s);
};
const asset=path=>readFileSync(new URL('../site'+path,import.meta.url));
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'};
const profiles={'/':'A'.repeat(43),'/revision':'B'.repeat(43),'/cliente':'C'.repeat(43)};
const style=`<style>#lab{background:#221e19;color:#ffdc81;font:600 15px system-ui;text-align:center;padding:12px;position:relative;z-index:99}
#lab a,.choice{display:inline-block;background:#ffda68;color:#241909;padding:12px;border-radius:14px;margin:4px;text-decoration:none;border:0;font:600 15px system-ui;cursor:pointer}</style>`;
const nav=`<div id="lab">DEMO LOCAL · Sin cobros · ${keep?'Guardado local':'Temporal'}<br><a href="/?empresas">Empresas</a><a href="/revision">Revisión</a><a href="/cliente">Cliente</a></div>`;
function html(path){
 const profile=profiles[path];
 return asset('/index.html').toString().replace('<head>',`<head><meta name="beta-profile" content="${profile}">${style}`)
 .replace(/const betaSandbox=[^;]+;/,'const betaSandbox=true;')
 .replace('Accediste con GitHub.','Perfil local de prueba.')
 .replace('</body>',`<script>
 document.body.insertAdjacentHTML('afterbegin','${nav}');
 window.addEventListener('load',()=>{
  const role=location.pathname;
  if(!location.search && !document.querySelector('#sgPlans[open]')){
   go(role==='/cliente'?'brands':'account');
   const root=document.querySelector(role==='/cliente'?'#sgFeed':'#sgPlans');
   if(root){root.biz=false;root.open=true}
  }
 });
 </script></body>`);
}
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'; worker-src 'none'");
 function send(body,code=200,type='text/html'){res.writeHead(code,{'Content-Type':type+'; charset=utf-8'});res.end(body)}
 try{
  const origin=env.BETA_ORIGIN;
  if('http://'+req.headers.host!==origin||!req.url.startsWith('/')||req.url.startsWith('//')||
    (req.method==='POST'&&req.headers.origin!==origin))return send('Prohibido',403);
  const url=new URL(req.url,origin),path=url.pathname;
  if(url.origin!==origin)return send('Prohibido',403);
  if(path==='/pago'){
   const id=url.searchParams.get('id'),s=contracts.get(id);
   if(!s||s.status!=='pending')return send('Solicitud cerrada. <a href="/">Volver</a>',409);
   if(req.method==='POST'){
    if(url.searchParams.get('ok')==='1'){s.status='authorized';s.paid=new Date().toISOString();contracts.set(id,s)}
    res.writeHead(303,{Location:s.back_url});return res.end();
   }
   return send(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${style}<body style="background:#171511;color:white;font:17px system-ui;padding:8vw;text-align:center"><h1>Pago simulado</h1>
    <p>$${s.auto_recurring.transaction_amount.toLocaleString('es-CL')} CLP mensuales · Sin cobro real</p>
    <form method="post"><button class="choice" formaction="?id=${id}&ok=1">Aprobar pago simulado</button>
    <button class="choice">Dejar pendiente</button></form></body></html>`);
  }
  if(path.startsWith('/members/')){
   const role=url.searchParams.get('role');
   if(!Object.hasOwn(profiles,role))return send('Perfil inválido',403);
   let body='';
   for await(const chunk of req){body+=chunk;if(body.length>4096)return send('Límite',413)}
   const request=new Request(url,{method:req.method,headers:req.headers,body:body||undefined});
   const response=await members(request,env,profiles[role],role==='/revision');
   const data=await response.json();
   if(data.url)data.url='/pago?id='+new URL(data.url).searchParams.get('preapproval_id');
   return send(JSON.stringify(data),response.status,'application/json');
  }
  if(req.method!=='GET')return send('Método inválido',405);
  if(Object.hasOwn(profiles,path))return send(html(path));
  if(!Object.hasOwn(hashes,path)||path==='/index.html')return send('No disponible',404);
  let content=asset(path);
  if(path==='/version.json'){
   const referring=new URL(req.headers.referer||origin);
   content=JSON.stringify({...JSON.parse(content),profile:profiles[referring.pathname]});
  }
  if(path==='/memberships.js')content=content.toString()
   .replace("'/members/'+path,","'/members/'+path+'?role='+encodeURIComponent(location.pathname),")
   .replace('type="email"','type="email" value="demo@example.invalid" readonly')
   .replace('Suscribirme con Mercado Pago','Simular suscripción')
   .replace('Renovación mensual con Mercado Pago.','Prueba local sin cobros ni datos reales.')
   .replace('Continuar en Mercado Pago','Continuar simulación');
  send(content,200,mime[extname(path)]||'application/octet-stream');
 }catch{send('Error de la demo local',500)}
});
server.on('error',error=>{
 if(error.code!=='EADDRINUSE')throw error;
 console.error('Puerto ocupado. Cierra la otra demo con Ctrl+C o usa probar-planes.cmd sin guardar.');
 process.exitCode=1;
});
server.listen(keep&&!process.argv.includes('--puerto-libre')?48731:0,'127.0.0.1',()=>{
 const origin=env.BETA_ORIGIN='http://127.0.0.1:'+server.address().port;
 console.log('SaleGo | DEMO LOCAL | '+origin+'/?empresas');
 console.log(keep?'Ctrl+C para terminar. Datos simulados guardados en '+storage:'Ctrl+C para terminar. Los contratos y descuentos de prueba se borran al cerrar.');
 if(process.platform==='win32'&&process.argv.includes('--open'))spawn('explorer.exe',[origin+'/?empresas'],{stdio:'ignore'}).on('error',()=>console.log('Abre el enlace en tu navegador.'));
});
