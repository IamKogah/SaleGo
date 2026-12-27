import {useEffect,useRef} from 'react';
import {BackHandler,Platform} from 'react-native';
type Place={tab:string;sheet:string|null};
const core:{move:(trail:Place[],now:Place)=>{trail:Place[];step:number;replace?:boolean};back:(trail:Place[])=>Place[]}=require('./back-core');
// Botón atrás del navegador y de Android: recorre las pantallas de SaleGo antes de salir.
export function useBack(now:Place,go:(place:Place)=>void){
 const trail=useRef<Place[]>([{tab:now.tab,sheet:now.sheet}]),skip=useRef(0),show=useRef(go),web=Platform.OS==='web';
 useEffect(()=>{show.current=go});
 useEffect(()=>{
  const next=core.move(trail.current,{tab:now.tab,sheet:now.sheet});trail.current=next.trail;
  if(!web)return;
  if(next.step>0)window.history.pushState({...window.history.state,salego:next.trail.length},'');
  if(next.step<0){skip.current++;window.history.back()}
 },[now.tab,now.sheet,web]);
 useEffect(()=>{
  const step=()=>{trail.current=core.back(trail.current);show.current(trail.current[trail.current.length-1])};
  if(web){
   const onPop=()=>{if(skip.current>0){skip.current--;return}step()};
   window.addEventListener('popstate',onPop);return()=>window.removeEventListener('popstate',onPop);
  }
  const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(trail.current.length<2)return false;step();return true});
  return()=>sub.remove();
 },[web]);
}
