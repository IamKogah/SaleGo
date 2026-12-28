import AsyncStorage from '@react-native-async-storage/async-storage';
import {AppState,Platform} from 'react-native';
import {openAccounts,openBeta} from './build-mode';
import {remoteCore} from './remote-types';
type Kind='screen'|'bank'|'promo'|'visit'|'device';
const core:{createCounter:()=>{add:(k:Kind,t:string)=>void;take:()=>object|null};visit:(last:string|null,today:string)=>'new'|'back'|null}=require('./usage-core');
const browser=Platform.OS==='web'&&typeof navigator!=='undefined'?navigator as Navigator&{globalPrivacyControl?:boolean}:null;
// Se respeta la señal del navegador que pide no ser contado.
const enabled=(!openBeta||openAccounts)&&!(browser&&(browser.globalPrivacyControl||browser.doNotTrack==='1'));
const counter=core.createCounter();
function flush(){
 const body=counter.take();
 if(body)fetch(remoteCore.ORIGIN+'/mobile/v1/usage',{method:'POST',credentials:'omit',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).catch(()=>{});
}
let timer:ReturnType<typeof setTimeout>|null=null;
export function count(kind:Kind,target:string){
 if(!enabled)return;
 counter.add(kind,target);
 if(!timer)timer=setTimeout(()=>{timer=null;flush()},20000);
}
export function startUsage(today:string,phone:boolean){
 if(!enabled)return()=>{};
 AsyncStorage.getItem('salego.visita').then(last=>{
  const kind=core.visit(last,today);if(!kind)return;
  count('visit',kind);count('device',phone?'phone':'computer');flush();
  return AsyncStorage.setItem('salego.visita',today);
 }).catch(()=>{});
 const sub=AppState.addEventListener('change',s=>{if(s!=='active')flush()});
 return()=>sub.remove();
}
