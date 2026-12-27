import React,{useMemo,useState} from 'react';
import {Pressable,View} from './drawn';
import {ActivityIndicator} from 'react-native';

import {TextInput} from './text';
import {Alert} from './alert';
import {Palette,Panel,Head,Hint,RText,RButton,Row,Segments,Choice,RefIcon,ui} from './ReferenceUI';
import {Columns} from './layout';
import {Check} from './LegalTexts';
import {core} from './types';
import {Entry,Income,screenCore} from './screens-types';
import {statementCore,PdfJob,ReviewRow} from './statement-types';
import {pickFile} from './pick-file';
import PdfReader from './PdfReader';

type Props={p:Palette;today:string;entries:Entry[];incomes:Income[];onAdd:(entries:Entry[],incomes:Income[])=>void;onUndo:(batchId:string)=>void;onDone:(month:string)=>void;onTop:()=>void};
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const short=(d:string)=>d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
export default function StatementImport({p,today,entries,incomes,onAdd,onUndo,onDone,onTop}:Props){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[job,setJob]=useState<PdfJob|null>(null);
 const [locked,setLocked]=useState<{data:string;name:string}|null>(null),[password,setPassword]=useState('');
 const [rows,setRows]=useState<ReviewRow[]|null>(null),[skipped,setSkipped]=useState(0),[fileName,setFileName]=useState(''),[limit,setLimit]=useState(30),[editing,setEditing]=useState('');
 const [added,setAdded]=useState<{count:number;month:string}|null>(null);
 const totals=useMemo(()=>statementCore.totals(rows||[]),[rows]),batches=useMemo(()=>statementCore.batches(entries,incomes),[entries,incomes]);
 const money=core.money;
 const show=(result:Parameters<typeof statementCore.review>[0],pdf:boolean)=>{setRows(statementCore.review(result,entries,incomes,pdf));setSkipped(result.skipped);setLimit(30);setEditing('');setLocked(null);setPassword('');setMessage('');onTop()};
 const fail=(e:unknown)=>setMessage(e instanceof Error&&e.message?e.message:'No se pudo leer el archivo.');
 const choose=async()=>{
  if(busy)return;
  setBusy(true);setMessage('');setAdded(null);setLocked(null);setPassword('');
  let reading=false;
  try{
   const file=await pickFile();
   if(!file)return;
   try{
    const type=statementCore.kind(file.name);
    if(!type)throw Error('Usa un archivo CSV, Excel (.xlsx) o PDF.');
    if(!file.size||file.size>statementCore.MAX_BYTES)throw Error('Elige un archivo de hasta 5 MB.');
    setFileName(file.name);
    if(type==='pdf'){const data=await file.base64();setLocked({data,name:file.name});setJob({data,password:''});reading=true}
    else show(await statementCore.readTable(type,await file.bytes(),today),false);
   }finally{file.discard()}
  }catch(e){fail(e)}
  finally{if(!reading)setBusy(false)}
 };
 const cancel=()=>{setRows(null);setLocked(null);setPassword('');setMessage('');onTop()};
 const change=(key:string,patch:Partial<ReviewRow>)=>setRows(v=>v&&v.map(x=>x.key===key?{...x,...patch}:x));
 const save=()=>{
  if(!rows||!totals.count)return;
  const next=statementCore.records(rows,'c'+id(),id),dates=[...next.entries,...next.incomes].map(x=>x.date).sort();
  onAdd(next.entries,next.incomes);
  setAdded({count:dates.length,month:dates[dates.length-1].slice(0,7)});setRows(null);onTop();
 };
 const reader=job&&<PdfReader key={job.password+job.data.length} job={job} onPages={pages=>{setJob(null);setBusy(false);try{show(statementCore.readPages(pages,today),true)}catch(e){setLocked(null);fail(e)}}} onError={code=>{setJob(null);setBusy(false);if(code!=='PASSWORD'&&code!=='WRONG_PASSWORD')setLocked(null);setMessage(statementCore.PDF_ERRORS[code])}}/>;
 if(rows)return <Columns left={
  <Panel p={p}>
   <Head p={p}>Revisa antes de anotar</Head>
   <Hint p={p}>{fileName} · {rows.length} movimientos{skipped?' · '+skipped+' filas omitidas':''}</Hint>
   <Row><View style={{flex:1,gap:4}}><Hint p={p}>Ingresos</Hint><RText p={p} style={{fontSize:21,fontWeight:'800',color:p.green}}>{money(totals.income)}</RText></View><View style={{flex:1,gap:4}}><Hint p={p}>Gastos</Hint><RText p={p} style={{fontSize:21,fontWeight:'800'}}>{money(totals.expense)}</RText></View></Row>
   <Hint p={p}>Quedan sin marcar los que conviene revisar: posibles duplicados, traspasos entre tus cuentas y datos dudosos.</Hint>
   <Row style={{flexWrap:'wrap'}}><RButton p={p} title="Marcar todos salvo duplicados" onPress={()=>setRows(v=>v&&v.map(x=>({...x,include:!x.duplicate})))} style={{flex:1}}/><RButton p={p} title="Desmarcar todos" onPress={()=>setRows(v=>v&&v.map(x=>({...x,include:false})))} style={{flex:1}}/></Row>
   <RButton p={p} primary title={totals.count?'Anotar '+totals.count+(totals.count===1?' movimiento':' movimientos'):'Marca al menos un movimiento'} onPress={save}/>
   <RButton p={p} title="Cancelar" onPress={cancel}/>
  </Panel>} right={
  <Panel p={p} style={{gap:4}}>{rows.slice(0,limit).map(x=><View key={x.key} style={{borderTopWidth:x.key==='0'?0:1,borderColor:p.line,paddingVertical:7,gap:7}}>
    <Row style={{alignItems:'center'}}>
     <View style={{flex:1}}><Check p={p} checked={x.include} label={x.name} onPress={()=>change(x.key,{include:!x.include})}/></View>
     <RText p={p} style={{fontWeight:'800',color:x.kind==='income'?p.green:p.ink}}>{(x.kind==='income'?'+':'−')+money(x.amount)}</RText>
    </Row>
    <Pressable accessibilityRole="button" accessibilityLabel={'Corregir '+x.name} accessibilityState={{expanded:editing===x.key}} onPress={()=>setEditing(v=>v===x.key?'':x.key)} style={{flexDirection:'row',alignItems:'center',gap:8,minHeight:36,paddingLeft:32}}><View style={{flex:1,gap:2}}><Hint p={p}>{short(x.date)} · {x.kind==='income'?'Ingreso':x.category}</Hint>{!!x.reason&&<RText p={p} style={{fontSize:12.5,color:p.gold}}>{x.reason}</RText>}</View><RefIcon name={editing===x.key?'down':'right'} size={17} color={p.muted}/></Pressable>
    {editing===x.key&&<View style={{gap:10,paddingBottom:6}}><Segments p={p} value={x.kind} options={[{id:'expense',label:'Gasto'},{id:'income',label:'Ingreso'}]} onChange={v=>change(x.key,{kind:v as ReviewRow['kind']})}/>{x.kind==='expense'&&<Choice p={p} label="Rubro" options={screenCore.CATEGORIES.map(c=>({id:c,label:c}))} value={x.category} onChange={category=>change(x.key,{category})}/>}</View>}
   </View>)}
   {rows.length>limit&&<RButton p={p} title={'Mostrar más ('+limit+' de '+rows.length+')'} onPress={()=>setLimit(v=>v+30)}/>}
  </Panel>}/>;
 return <Columns left={<>
  {added&&<Panel p={p} style={{borderColor:p.gold}}><Head p={p}>{added.count===1?'1 movimiento anotado':added.count+' movimientos anotados'}</Head><Hint p={p}>Ya están en tus ingresos y gastos. Si algo no calza, puedes deshacer la cartola más abajo.</Hint><RButton p={p} primary title="Ver en Mi ahorro" onPress={()=>onDone(added.month)}/></Panel>}
  <Panel p={p}>
   <Head p={p}>Elige tu cartola</Head>
   <Hint p={p}>Descárgala desde la web o la app de tu banco. Sirven CSV, Excel (.xlsx) y PDF con texto, en pesos chilenos, de hasta 5 MB.</Hint>
   {busy?<Row><ActivityIndicator color={p.gold}/><RText p={p}>Leyendo el archivo…</RText></Row>:<RButton p={p} primary icon="upload" title="Elegir archivo" onPress={()=>void choose()}/>}
   {!!message&&<View accessibilityLiveRegion="polite"><RText p={p} style={{color:p.gold,lineHeight:20}}>{message}</RText></View>}
   {locked&&!busy&&<><TextInput accessibilityLabel="Clave del PDF" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="off" textContentType="none" placeholder="Clave del PDF" placeholderTextColor={p.muted} style={[ui.input,{borderColor:p.line,backgroundColor:p.bg,color:p.ink}]}/><Hint p={p}>Es la clave para abrir este archivo, no la de tu banco. No se guarda.</Hint><RButton p={p} title="Abrir PDF" onPress={()=>{if(!password)return;setBusy(true);setMessage('');setJob({data:locked.data,password})}}/></>}
  </Panel>
  </>} right={<>
  <Panel p={p}><Head p={p}>Tu información queda contigo</Head><Hint p={p}>SaleGo lee la cartola en este dispositivo. No la sube a internet ni guarda el archivo, su clave o tu número de cuenta. Solo quedan los movimientos que confirmes.</Hint></Panel>
  {batches.length>0&&<Panel p={p}><Head p={p}>Cartolas anotadas</Head>{batches.map(b=><Row key={b.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:10}}><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700'}}>{short(b.from)} al {short(b.to)}</RText><Hint p={p}>{b.count===1?'1 movimiento':b.count+' movimientos'} · +{money(b.income)} · −{money(b.expense)}</Hint></View><RButton p={p} title="Deshacer" onPress={()=>Alert.alert('Deshacer cartola','Se quitarán los movimientos de esta cartola que siguen en tu registro ('+b.count+').',[{text:'Cancelar',style:'cancel'},{text:'Deshacer',style:'destructive',onPress:()=>{onUndo(b.id);setAdded(null)}}])}/></Row>)}</Panel>}
  {reader}
 </>}/>;
}
