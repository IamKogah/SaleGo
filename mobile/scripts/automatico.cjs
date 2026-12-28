'use strict';
// Actualización diaria en el computador de Matías, con el Programador de tareas de Windows.
// Solo se enciende si él ejecuta «activar». Corre con su usuario, sin administrador ni claves guardadas aquí.
// No ejecuta git pull: usa el código que ya está en la carpeta y nunca trae código nuevo por su cuenta.
// Uso: automatico.cmd activar [HH:MM] | estado | correr | desactivar
const fs=require('node:fs'),path=require('node:path'),{spawnSync,spawn}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),NAME='SaleGo - actualizar descuentos',HOUR='10:20';
const stateFile=path.resolve(__dirname,'../.automatico.json'),logFile=path.resolve(__dirname,'../.automatico.log');
const esc=v=>String(v).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hour=v=>{const m=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(v||HOUR).trim());if(!m)throw Error('Escribe la hora así: 10:20');return m[1].padStart(2,'0')+':'+m[2]};
const local=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
// Si el computador estaba apagado a esa hora, la tarea corre al encenderlo (StartWhenAvailable).
function taskXml({folder,time,day,user}){
 return `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
 <RegistrationInfo><Description>Revisa los descuentos de SaleGo y publica la beta gratis. Para apagarla: automatico.cmd desactivar</Description></RegistrationInfo>
 <Triggers><CalendarTrigger><StartBoundary>${day}T${time}:00</StartBoundary><Enabled>true</Enabled><ScheduleByDay><DaysInterval>1</DaysInterval></ScheduleByDay></CalendarTrigger></Triggers>
 <Principals><Principal id="Author"><UserId>${esc(user)}</UserId><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals>
 <Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><StartWhenAvailable>true</StartWhenAvailable><RunOnlyIfNetworkAvailable>true</RunOnlyIfNetworkAvailable><ExecutionTimeLimit>PT4H</ExecutionTimeLimit><Enabled>true</Enabled></Settings>
 <Actions Context="Author"><Exec><Command>${esc(path.win32.join(folder,'automatico.cmd'))}</Command><Arguments>correr</Arguments><WorkingDirectory>${esc(folder)}</WorkingDirectory></Exec></Actions>
</Task>
`;
}
const readState=()=>{try{const v=JSON.parse(fs.readFileSync(stateFile,'utf8'));return v&&typeof v==='object'?v:{}}catch{return {}}};
// Publicar no asegura que la lectura del banco haya funcionado: se informa aparte.
const one=f=>{try{return JSON.parse(fs.readFileSync(path.resolve(__dirname,'../src/salego',f),'utf8')).reviewedOn||''}catch{return ''}};
const readOn=()=>({'Banco de Chile':one('bank-chile.json'),Cencosud:one('cencosud.json')});
function describe(state,now=new Date(),banks={}){
 const when=v=>new Date(v).toLocaleString('es-CL',{dateStyle:'short',timeStyle:'short'}),out=[];
 out.push(state.ok?'Última actualización publicada: '+when(state.ok)+'.':'Todavía no hay una actualización automática publicada.');
 if(state.failed&&(!state.ok||state.failed>state.ok))out.push('El último intento falló: '+when(state.failed)+'. El detalle está en mobile\\.automatico.log.');
 if(state.ok&&now-Date.parse(state.ok)>3*864e5)out.push('AVISO: van más de 3 días sin actualizar. A los 7 la app empieza a ocultar descuentos.');
 for(const [name,day] of Object.entries(banks))out.push(name+': '+(day?'leído por última vez el '+day.split('-').reverse().join('/')+'.':'todavía sin lectura automática.'));
 return out;
}
async function run({attempt,wait=ms=>new Promise(r=>setTimeout(r,ms)),save=s=>fs.writeFileSync(stateFile,JSON.stringify(s)),state=readState(),now=()=>new Date().toISOString(),log=console.log}){
 for(let i=0;i<2;i++){
  if(await attempt()===0){save({...state,ok:now()});log('\nListo: descuentos revisados y beta publicada.');return 0}
  if(i===0){log('\nNo se pudo publicar. Se intenta otra vez en 10 minutos; puedes cerrar esta ventana si prefieres hacerlo a mano.');await wait(600000)}
 }
 save({...state,failed:now()});return 1;
}
const attempt=()=>new Promise(done=>{
 const out=fs.createWriteStream(logFile),child=spawn('cmd.exe',['/d','/c','.\\beta-gratis.cmd','publicar'],{cwd:root,stdio:['ignore','pipe','pipe']});
 for(const s of [child.stdout,child.stderr])s.on('data',b=>{process.stdout.write(b);out.write(b)});
 child.on('error',()=>{out.end();done(1)});child.on('close',c=>{out.end();done(c===0?0:1)});
});
async function main([action='estado',value]){
 if(process.platform!=='win32'){console.error('Este comando es para el computador con Windows.');return 1}
 const tasks=(...a)=>spawnSync('schtasks.exe',a,{encoding:'utf8',windowsHide:true}),exists=()=>tasks('/Query','/TN',NAME).status===0;
 if(action==='correr')return run({attempt});
 if(action==='activar'){
  const time=hour(value),file=path.join(require('node:os').tmpdir(),'salego-tarea.xml');
  const user=[process.env.USERDOMAIN,process.env.USERNAME].filter(Boolean).join('\\');
  fs.writeFileSync(file,'\ufeff'+taskXml({folder:root,time,day:local(new Date()),user}),'utf16le');
  const r=tasks('/Create','/TN',NAME,'/XML',file,'/F');fs.rmSync(file,{force:true});
  if(r.status!==0||!exists()){console.error('Windows no creó la tarea: '+String(r.stderr||r.stdout).trim()+'\nCopia este mensaje en el chat de SaleGo.');return 1}
  console.log('ACTUALIZACION AUTOMATICA ENCENDIDA\nTodos los días a las '+time+' se revisan los descuentos y se publica la beta gratis.\nSi el computador está apagado a esa hora, corre cuando lo enciendas.\nPara ver cómo va: .\\automatico.cmd estado\nPara apagarla:    .\\automatico.cmd desactivar');return 0;
 }
 if(action==='desactivar'){
  if(!exists()){console.log('La actualización automática ya estaba apagada.');return 0}
  if(tasks('/Delete','/TN',NAME,'/F').status!==0||exists()){console.error('Windows no pudo borrar la tarea. Copia este mensaje en el chat de SaleGo.');return 1}
  console.log('ACTUALIZACION AUTOMATICA APAGADA');return 0;
 }
 if(action==='estado'){console.log('Actualización automática: '+(exists()?'ENCENDIDA':'APAGADA'));for(const l of describe(readState(),new Date(),readOn()))console.log(l);return 0}
 console.error('Usa: activar, estado, correr o desactivar.');return 1;
}
module.exports={taskXml,hour,describe,run,NAME};
if(require.main===module)main(process.argv.slice(2)).then(c=>{process.exitCode=c},e=>{console.error(e.message);process.exitCode=1});
