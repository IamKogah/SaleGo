import React,{useEffect,useRef,useState} from 'react';
import {View} from 'react-native';
import {WebView,type WebViewProps} from 'react-native-webview';
import type {PdfError,PdfJob,Word} from './statement-types';
type Reader={injectJavaScript:(code:string)=>void};
// Los tipos de esta versión no aceptan React 19.3; se declaran solo los que usamos.
const Browser=WebView as unknown as React.ComponentType<WebViewProps&{ref?:React.Ref<Reader>}>;
type Props={job:PdfJob;onPages:(pages:Word[][])=>void;onError:(code:PdfError)=>void};
// PDF.js necesita un navegador. Se usa uno oculto, sin red, con el lector incluido en la app.
export default function PdfReader({job,onPages,onError}:Props){
 const view=useRef<Reader>(null),done=useRef(false),sent=useRef(false);
 const [html,setHtml]=useState('');
 const finish=(run:()=>void)=>{if(!done.current){done.current=true;run()}};
 const fail=useRef(onError);
 useEffect(()=>{fail.current=onError});
 useEffect(()=>{const timer=setTimeout(()=>{if(!done.current){done.current=true;fail.current('TIMEOUT')}},45000);return()=>{done.current=true;clearTimeout(timer)}},[]);
 // El lector pesa 1,5 MB: se carga solo al abrir una cartola PDF.
 useEffect(()=>{let active=true;import('./generated/cartola-pdf.json').then(m=>{const file=m as unknown as {html?:string;default?:{html:string}};const text=file.default?.html||file.html;if(!text)throw Error();if(active)setHtml(text)}).catch(()=>{if(active&&!done.current){done.current=true;fail.current('READ')}});return()=>{active=false}},[]);
 if(!html)return null;
 return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:'absolute',width:1,height:1,opacity:0}}>
  <Browser ref={view} source={{html,baseUrl:'about:blank'}} originWhitelist={['about:*']} incognito javaScriptEnabled domStorageEnabled={false} cacheEnabled={false} onShouldStartLoadWithRequest={r=>r.url.startsWith('about:')} onError={()=>finish(()=>onError('READ'))} onContentProcessDidTerminate={()=>finish(()=>onError('READ'))}
   onMessage={e=>{
    let data:{ready?:boolean;pages?:Word[][];error?:PdfError};
    try{data=JSON.parse(e.nativeEvent.data)}catch{return}
    if(data.ready&&!sent.current){sent.current=true;view.current?.injectJavaScript('window.salegoRead('+JSON.stringify(job.data)+','+JSON.stringify(job.password)+');true;')}
    else if(data.pages)finish(()=>onPages(data.pages!));
    else if(data.error)finish(()=>onError(data.error!));
   }}/>
 </View>;
}
