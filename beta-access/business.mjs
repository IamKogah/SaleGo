const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fail=(error,status=400)=>Response.json({error},{status});
export function rut(value){
 if(typeof value!=='string'||!/^[\d.kK-]{8,12}$/.test(value))return '';
 const s=value.replaceAll('.','').replace('-','').toUpperCase();
 if(!/^[1-9]\d{6,7}[0-9K]$/.test(s))return '';
 const n=s.slice(0,-1);
 const total=[...n].reverse().reduce((sum,d,i)=>sum+Number(d)*(2+i%6),0);
 return '0K987654321'[total%11]===s.at(-1)?n+'-'+s.at(-1):'';
}
export async function register(db,b,owner){
 const id=rut(b.rut);
 if(!id)return fail('Revisa el RUT y el dígito verificador.');
 for(const [field,max] of Object.entries({name:70,address:160,contact:80,email:150,phone:22})){
  if(typeof b[field]!=='string'||b[field].trim().length<2||b[field].length>max)return fail('Completa los datos de la empresa.');
 }
 const phone=b.phone.replace(/[ ()-]/g,'').replace(/^\+?56(?=\d{9}$)/,'');
 if(!email.test(b.email.trim())||!/^\d{9}$/.test(phone))return fail('Revisa el correo y el teléfono chileno de 9 dígitos.');
 const logo=b.logo??'';
 if(typeof logo!=='string'||logo.length>70000||(logo&&!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(logo)))return fail('Selecciona un logo válido.');
 if(logo){
  try{if(!atob(logo.split(',')[1]).endsWith('\xff\xd9'))throw Error()}
  catch{return fail('Imagen incompleta. Selecciona otro archivo.')}
 }
 const now=Date.now(),version=b.updated??0;
 if(!Number.isSafeInteger(version))return fail('Versión no válida.');
 const write=db.prepare(`INSERT INTO business_profiles(owner,id,rut,name,address,contact,email,phone,logo,updated)
  VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner) DO UPDATE SET name=excluded.name,address=excluded.address,
  contact=excluded.contact,email=excluded.email,phone=excluded.phone,logo=excluded.logo,updated=excluded.updated
  WHERE business_profiles.rut=excluded.rut AND business_profiles.updated=?`)
  .bind(owner,crypto.randomUUID(),id,b.name.trim(),b.address.trim(),b.contact.trim(),b.email.trim(),'+56'+phone,logo,now,version);
 const reset=db.prepare("DELETE FROM company_records WHERE kind='identity' AND target=? AND changes()=1").bind(owner);
 try{
  const [result]=await db.batch([write,reset]);
  if(!result.meta.changes)return fail('Recarga la ficha. El RUT no se puede modificar.',409);
  return Response.json({ok:true,updated:now});
 }catch(e){
  if(String(e).includes('UNIQUE constraint'))return fail('No se pudo registrar ese RUT. Contacta a SaleGo.',409);
  throw e;
 }
}
export function registration(){
 return new Response(`<!doctype html><html lang="es-CL"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Perfil de empresa · SaleGo</title><style>
*{box-sizing:border-box}body{color-scheme:dark;background:#151411;color:#fff8eb;margin:0;font:16px/1.45 system-ui}
main{margin:auto;width:min(100%,720px);padding:24px 16px calc(60px + env(safe-area-inset-bottom))}
a,output,em{color:#ffd065;text-decoration:none;font-style:normal}header,.logo{display:flex;align-items:center;justify-content:space-between;gap:14px}header{padding-bottom:18px;border-bottom:1px solid #443a2b}b{font-size:22px}
h1{font-size:30px;letter-spacing:-1px;margin:24px 0 6px}p,small{color:#d3c9b8}form{padding:18px;background:#23201c;border:1px solid #41382c;border-radius:22px;display:grid;gap:16px}
input,button{display:block;min-width:0;width:100%;padding:12px;font:inherit;border-radius:12px;border:1px solid #544936;background:#171613;color:inherit;margin-top:5px}
button{font-weight:650;cursor:pointer;color:#201709;background:#ffd065}button:disabled{opacity:.6}label{min-width:0;font-weight:550}.logo{justify-content:start}.logo label{flex:1}img{width:72px;height:72px;border-radius:16px;object-fit:cover}
#remove{color:#ffda83;background:none;width:auto}button[hidden],img[hidden]{display:none}output{display:block;margin:10px 0}
@media(min-width:580px){form{grid-template-columns:1fr 1fr}.wide,button{grid-column:1/-1}}
</style><main><header><b>Sale<em>Go</em></b><a href="/?empresas">Volver a Empresas</a></header>
<h1>Perfil de empresa</h1><p>Registra tu negocio o actualiza sus datos de contacto. Solo tú y la administración pueden ver esta ficha.</p>
<form inert><div class="logo wide"><img alt="Logo" hidden><label>Logo opcional<input id="file" type="file" accept="image/png,image/jpeg,image/webp"></label></div>
<button id="remove" type="button" hidden>Quitar logo</button>
<label>Nombre comercial<input name="name" required maxlength="70" minlength="2"></label>
<label>RUT de la empresa<input name="rut" required maxlength="12" placeholder="12.345.678-5"></label>
<label class="wide">Dirección, comuna y región<input name="address" required maxlength="160" minlength="2"></label>
<label class="wide">Persona de contacto<input name="contact" required maxlength="80" minlength="2"></label>
<label>Correo de contacto<input type="email" name="email" required maxlength="150"></label>
<label>Teléfono<input type="tel" name="phone" required placeholder="+56 9 1234 5678" maxlength="22"></label>
<small class="wide">El RUT quedará fijo. Al guardar, la ficha pasará a revisión manual. Usa imágenes PNG, JPG o WebP de hasta 3 MB.</small>
<button id="save">Guardar empresa</button><output class="wide" role="status"></output></form></main>
<script>(${profileUI.toString()})()</script></html>`,{headers:{'Content-Type':'text/html; charset=utf-8'}});
}
async function profileUI(){
 const $=s=>document.querySelector(s),form=$('form'),status=$('output'),file=$('#file'),image=$('img'),save=$('#save');
 let logo='',updated=0;
 function show(value){
  logo=value;image.hidden=$('#remove').hidden=!value;
  if(value)image.src=value;else image.removeAttribute('src');
 }
 $('#remove').onclick=()=>{file.value='';show('')};
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  save.disabled=file.disabled=true;
  try{
   if(f.size>3000000||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error();
   const bitmap=await createImageBitmap(f),canvas=document.createElement('canvas');
   canvas.width=canvas.height=192;
   const ctx=canvas.getContext('2d'),k=192/Math.max(bitmap.width,bitmap.height);
   ctx.fillStyle='white';ctx.fillRect(0,0,192,192);
   ctx.drawImage(bitmap,(192-bitmap.width*k)/2,(192-bitmap.height*k)/2,bitmap.width*k,bitmap.height*k);
   bitmap.close();show(canvas.toDataURL('image/jpeg',.82));status.textContent='';
  }catch{status.textContent='No pudimos abrir la imagen. Prueba con otro archivo.';file.value=''}
  finally{save.disabled=file.disabled=false}
 };
 try{
  const r=await fetch('/members/profile',{cache:'no-store'});
  if(!r.ok)throw Error();
  const profile=await r.json();updated=profile.updated||0;show(profile.logo||'');
  for(const input of form.querySelectorAll('[name]'))input.value=profile[input.name]||'';
  form.elements.rut.readOnly=!!updated;form.inert=false;
 }catch{status.textContent='No se pudo cargar tu ficha. Vuelve a iniciar sesión.'}
 form.onsubmit=async e=>{
  e.preventDefault();if(save.disabled)return;
  save.disabled=true;status.textContent='Guardando…';
  try{
   const r=await fetch('/members/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),action:'register',logo,updated})});
   const result=await r.json();
   if(!r.ok){status.textContent=result.error;return}
   updated=result.updated;form.elements.rut.readOnly=true;status.textContent='Empresa guardada. Pendiente de verificación.';
  }catch{status.textContent='No se confirmó el guardado. Recarga antes de repetir.'}
  finally{save.disabled=false}
 };
}
