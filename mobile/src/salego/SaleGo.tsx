import React, { useEffect, useMemo, useRef, useState } from 'react';
import {BankMark} from './BankLogo';
import {useBack} from './back';
import Toast from './Toast';
import {Pressable,View,LinearGradient,DrawnProvider,FestiveScene} from './drawn';
import {craftCore} from './craft-types';
import {Animated,AppState,Linking,Modal,Platform,ScrollView,StatusBar,StyleSheet,useColorScheme,useWindowDimensions} from 'react-native';

import {Text,TextInput,CrayonLetters} from './text';
import {Alert,alertColors} from './alert';
import {pageColor} from './page-color';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from './Glyph';
import { SvgXml } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {headingLevel,mainArea,useDialogName} from './a11y';
import TabBarSurface,{NativeTabBar,nativeTabBar} from './TabBarSurface';
import { Benefit, brand, core, dataset } from './types';
import {MerchantFeed} from './MerchantPromos';
import {openAccounts,openBeta} from './build-mode';
import {BusinessPortal} from './BusinessPortal';
import AccountAccess from './AccountAccess';
import {count,startUsage} from './usage';
import {shareText} from './share';
import WalletScreen from './Wallet';
import SearchScreen from './SearchScreen';
import WatchScreen,{WatchMode} from './WatchScreen';
import {watchCore,WatchState,WatchPrefs} from './watch-types';
import {searchCore,SearchHistory,SearchScope} from './search-types';
import { wallet, programs, programCampaigns, publishedConvenios, WalletCard, Program } from './wallet-types';
import { Back, IconAction, ListRow, pressed, Palette, RefIcon, RefIconName, Segments, RButton, Panel, Row, NavigationRow, Head, Hint, RText } from './ReferenceUI';
import { FavoritesScreen, SavingsScreen, AccountScreen } from './ReferenceScreens';
import {authCore} from './auth-types';
import type {AuthProfile} from './auth-types';
import {authSession,authConfigured,googleNative} from './auth-runtime';
import {businessCore,BusinessWorkspace} from './business-types';
import { Entry, Extra, screenCore } from './screens-types';
import { Subscriptions, subscriptionCore } from './subscription-types';
import MyBenefits from './MyBenefits';
import Onboarding from './Onboarding';
import {onboardingCore,OnboardingPreference,OnboardingDraft,Audience} from './onboarding-types';
import { experience, OfferContext } from './experience-types';
import { myBenefits } from './my-benefits-types';
import {copy} from './copy-types';
import {legal} from './legal-types';
import {themeCore,ThemeId} from './theme-types';
import AppearancePicker,{SeasonalGreeting} from './AppearancePicker';
import {HomeDiscovery,QuickActions,AgendaScreen} from './DiscoveryScreens';
import {discovery,AgendaOrigin,AgendaScope,AgendaItem,PlanSeed} from './discovery-types';
import {dailyCore,DailyState,Notice,FavoriteView,WatchEvent} from './daily-types';
import {DailyOverview,ShoppingScreen,GoalCard,NoticeCenter} from './DailyScreens';
import {personalCore} from './personal-types';
import {RecommendationsScreen,CompareScreen,WeeklyScreen} from './PersonalScreens';
import {assistantCore,ScheduledPurchase} from './assistant-types';
import AssistantScreen from './AssistantScreen';
import {gogoCore,GogoState,GogoPosition,GogoSmartTip,GogoMissionId} from './gogo-types';
import GogoFloating from './GogoFloating';
import {GogoSettings} from './Gogo';
import NearbyScreen from './NearbyScreen';
import {Columns,Grid,Sidebar,SideItem,useWide} from './layout';
import StatementImport from './StatementImport';
import {statementCore} from './statement-types';

type IconName=React.ComponentProps<typeof Ionicons>['name'];
type Tab='Inicio'|'Billetera'|'Favoritos'|'Mi ahorro'|'Mi cuenta'|'Mis beneficios'|'Agenda'|'Lista de compras'|'Para ti'|'Comparador'|'Resumen semanal'|'Asistente de ahorro'|'Buscar'|'Siguiendo'|'Cerca de ti'|'Subir cartola';
type Sheet='filters'|'categories'|'menu'|'notices'|'detail'|'appearance'|'gogo'|null;
const categories:{label:string;values:string[];icon:RefIconName}[]=[
 {label:'Súper',values:['Supermercado','Supermercados'],icon:'cart'},
 {label:'Comida',values:['Gastronomía','Restaurantes'],icon:'food'},
 {label:'Farmacias',values:['Farmacias'],icon:'pill'},
 {label:'Bencina',values:['Combustible'],icon:'fuel'},
 {label:'Más',values:[],icon:'grid'},
];
const tabs:{label:Tab;icon:RefIconName;menuIcon:IconName;symbol:string;selectedSymbol:string}[]=[{label:'Inicio',icon:'home',menuIcon:'home-outline',symbol:'house',selectedSymbol:'house.fill'},{label:'Billetera',icon:'card',menuIcon:'card-outline',symbol:'creditcard',selectedSymbol:'creditcard.fill'},{label:'Favoritos',icon:'heart',menuIcon:'heart-outline',symbol:'heart',selectedSymbol:'heart.fill'},{label:'Mi ahorro',icon:'wallet',menuIcon:'wallet-outline',symbol:'wallet.bifold',selectedSymbol:'wallet.bifold.fill'},{label:'Mi cuenta',icon:'user',menuIcon:'person-outline',symbol:'person',selectedSymbol:'person.fill'}];
const nativeTabs=tabs.map(t=>({key:t.label,symbol:t.symbol,selectedSymbol:t.selectedSymbol}));
const bankOrder=['MACHBANK','Tenpo','Banco de Chile','Bci','BancoEstado','Santander','Itaú','Cencosud'];
const {status:dailyStatus}:{status:{failed:boolean}}=require('./catalog-daily-core');
const key='salego.native.v1';
const all=core.merged(dataset);
const banksAll=[...new Set([...bankOrder.filter(b=>all.some(o=>o.bank===b)),...all.map(o=>o.bank)])];
const catsAll=[...new Set(all.map(o=>o.category))].sort((a,b)=>a.localeCompare(b,'es'));
const shortDate=(d:string)=>copy.date(d);
const toggle=(arr:string[],v:string)=>arr.includes(v)?arr.filter(x=>x!==v):[...arr,v];

// Mientras llega lo guardado se reserva el espacio: así nada salta al aparecer.
function HomeSkeleton({p}:{p:Palette}){
 return <View accessibilityLabel="Cargando descuentos" style={{gap:12,opacity:.6}}>{[30,46,66,226,84,176,54].map((height,i)=><View key={i} style={{height,borderRadius:i<2?23:20,width:i===0?'62%':'100%',backgroundColor:p.surface}}/>)}</View>;
}
function Icon({name,p,size=22,color}:{name:IconName;p:Palette;size?:number;color?:string}){return <Ionicons name={name} size={size} color={color||p.ink}/>;}
function Title({children,p}:{children:React.ReactNode;p:Palette}){return <Text accessibilityRole="header" {...headingLevel(1)} style={[{color:p.ink},styles.title]}><CrayonLetters>{children}</CrayonLetters></Text>;}
function Label({children,p,style,lines}:{children:React.ReactNode;p:Palette;style?:any;lines?:number}){return <Text numberOfLines={lines} style={[{color:p.ink,fontSize:14},style]}>{children}</Text>;}
function Button({title,onPress,p,icon,refIcon,active=false,style}:{title:string;onPress:()=>void;p:Palette;icon?:IconName;refIcon?:RefIconName;active?:boolean;style?:any}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={pressed([styles.button,{borderColor:active?p.gold:p.line,backgroundColor:active?p.active:p.surface},style])}>
  {refIcon?<RefIcon name={refIcon} color={active?p.gold:p.ink} size={18}/>:icon&&(icon==='pricetag-outline'?<RefIcon name="ranking" color={p.ink} size={17}/>:<Icon name={icon} p={p} size={17} color={active?p.gold:p.ink}/>)}<Label p={p} style={{fontWeight:'700',color:active?p.gold:p.ink,textAlign:'center'}}>{title}</Label>
 </Pressable>;
}
function Coupon({o,p,day,saved,onOpen,onSave,calendarDate}:{o:Benefit;p:Palette;day:string;saved:boolean;onOpen:()=>void;onSave:()=>void;calendarDate?:string}){
 const c=core.coupon(o), status=calendarDate&&calendarDate!==day?{label:shortDate(calendarDate),today:false}:o.end<day?{label:'Vencido',today:false}:core.availability(o,day);
 return <View style={[styles.coupon,{backgroundColor:p.surface,borderColor:p.line}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={o.name+', '+o.discount+', '+o.bank+', '+status.label} onPress={onOpen} style={pressed(styles.couponMain,.99)}>
   <View style={[styles.stub,{backgroundColor:p.stub}]}>
    {!!c.prefix&&<Label p={p} style={{fontSize:10,color:p.muted,lineHeight:11}}>{c.prefix.trim()}</Label>}
    <Text numberOfLines={c.amount.length>8?2:1} maxFontSizeMultiplier={1.05} adjustsFontSizeToFit minimumFontScale={.65} style={{fontSize:c.amount.length>8?16:c.amount.length>6?18:c.amount.length>5?21:29,fontWeight:'800',color:p.couponAccent,textAlign:'center',letterSpacing:-.6}}>{c.amount}</Text>
    {!!c.label&&<Text numberOfLines={2} maxFontSizeMultiplier={1.2} style={{fontSize:11,color:p.ink,textAlign:'center',lineHeight:13}}>{c.label}</Text>}
   </View>
   <View style={{flex:1,minWidth:0,paddingHorizontal:12,paddingVertical:9,justifyContent:'center',gap:4}}>
    <Text numberOfLines={2} style={{fontSize:15,fontWeight:'700',color:p.ink}}>{o.name.trim()}</Text>
    <View style={{flexDirection:'row',alignItems:'center',gap:5,flexWrap:'wrap'}}>
     <BankMark bank={o.bank} size={17} p={p}/><Text numberOfLines={1} style={{fontSize:11.4,color:p.ink,maxWidth:'64%'}}>{o.bank}</Text>
     <View style={{flexDirection:'row',alignItems:'center',gap:4}}><View style={{width:6,height:6,borderRadius:3,backgroundColor:status.today?p.green:p.muted}}/><Text style={{fontSize:11.4,color:status.today?p.ink:p.muted}}>{status.label}</Text></View>
    </View>
   </View>
  </Pressable>
  <Pressable accessibilityRole="button" accessibilityLabel={saved?'Quitar de favoritos':'Guardar beneficio'} onPress={onSave} hitSlop={7} style={{paddingHorizontal:12,justifyContent:'center'}}><RefIcon name="heart" filled={saved} color={saved?p.gold:p.ink} size={21}/></Pressable>
  <View pointerEvents="none" style={{position:'absolute',left:85,top:8,bottom:8,width:1.5,justifyContent:'space-between'}}>{Array.from({length:13},(_,i)=><View key={i} style={{width:1.5,height:2,backgroundColor:p.line}}/>)}</View>
  {['top','bottom'].map(edge=><View key={edge} pointerEvents="none" style={{position:'absolute',left:78,[edge]:-7,width:14,height:14,borderRadius:7,backgroundColor:p.bg,borderWidth:1,borderColor:p.line}}/>)}
 </View>;
}

export default function SaleGo(){
 const system=useColorScheme(),wide=useWide();
 const [gogoTuck]=useState(()=>new Animated.Value(0)),tuckTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(tuckTimer.current)clearTimeout(tuckTimer.current)},[]);const insets=useSafeAreaInsets();
 const [theme,setTheme]=useState<ThemeId>('system');
 const p=themeCore.resolveTheme(theme,system),dark=p.dark;
 const logoXml=useMemo(()=>{const svg=themeCore.logoSvg(brand,p);return p.craft?craftCore.art(p.craft.kind,svg,7,72):svg},[p]),screen=useWindowDimensions();
 const [tab,setTab]=useState<Tab>('Inicio'),[sheet,setSheet]=useState<Sheet>(null),[detail,setDetail]=useState<Benefit|null>(null),[detailDate,setDetailDate]=useState('');
 const [agendaScope,setAgendaScope]=useState<AgendaScope>('all'),[agendaOrigin,setAgendaOrigin]=useState<AgendaOrigin>('Inicio'),[agendaVisit,setAgendaVisit]=useState(0);
 const [watch,setWatch]=useState<WatchState>(()=>watchCore.observe(watchCore.clean(null),all,core.day()));
 const [watchMode,setWatchMode]=useState<WatchMode>('following'),[watchEvent,setWatchEvent]=useState<WatchEvent|null>(null),[watchVisit,setWatchVisit]=useState(0),[watchOrigin,setWatchOrigin]=useState<'Inicio'|'Favoritos'|'Mi cuenta'|'Buscar'|'Avisos'>('Inicio');
 const [daily,setDaily]=useState<DailyState>(()=>dailyCore.clean(null)),[favoriteView,setFavoriteView]=useState<FavoriteView>('bank'),[shoppingCategory,setShoppingCategory]=useState('');
 const [gogo,setGogo]=useState<GogoState>(()=>gogoCore.clean(null));
 const moveGogo=React.useCallback((position:GogoPosition)=>setGogo(v=>({...v,position})),[]);
 const markGogoTip=React.useCallback((tip:GogoSmartTip,day:string)=>setGogo(v=>gogoCore.markTip(v,tip,day)),[]);
 const [shoppingSchedule,setShoppingSchedule]=useState<ScheduledPurchase[]>([]),[shoppingOrigin,setShoppingOrigin]=useState<'Inicio'|'Asistente de ahorro'>('Inicio');
 const [compareIds,setCompareIds]=useState<string[]>([]),[compareOrigin,setCompareOrigin]=useState<'Inicio'|'Para ti'|'Buscar'>('Inicio');
 const [globalQuery,setGlobalQuery]=useState(''),[globalScope,setGlobalScope]=useState<SearchScope>('all'),[globalMine,setGlobalMine]=useState(false),[searchHistory,setSearchHistory]=useState<SearchHistory>(()=>searchCore.cleanHistory(null,all));
 const [benefitsQuery,setBenefitsQuery]=useState(''),[benefitsVisit,setBenefitsVisit]=useState(0);
 const [q,setQ]=useState(''),[bank,setBank]=useState(''),[cats,setCats]=useState<string[]>([]),[mine,setMine]=useState(false),[ranking,setRanking]=useState(false),[onlyToday,setOnlyToday]=useState(false),[card,setCard]=useState('');
 const [memberSaved,setMemberSaved]=useState<string[]>([]),[savingsSeed,setSavingsSeed]=useState<OfferContext|null>(null),[savingsVisit,setSavingsVisit]=useState(0),[savingsStartPurchase,setSavingsStartPurchase]=useState(false);
 const [weeklyOrigin,setWeeklyOrigin]=useState<'Mi ahorro'|'Asistente de ahorro'>('Mi ahorro');
 const [nearbyFocus,setNearbyFocus]=useState<Benefit|null>(null),[savingsMonth,setSavingsMonth]=useState(''),[statementOrigin,setStatementOrigin]=useState<'Inicio'|'Mi ahorro'>('Mi ahorro');
 const [saved,setSaved]=useState<string[]>([]),[banks,setBanks]=useState<string[]>([]),[entries,setEntries]=useState<Entry[]>([]);
 const [ready,setReady]=useState(false),[storageError,setStorageError]=useState(false),[limit,setLimit]=useState(15),[today,setToday]=useState(core.day());
 const [subscriptions,setSubscriptions]=useState<Subscriptions>(()=>subscriptionCore.cleanSubscriptions(null,core.day()));
 const [extra,setExtra]=useState<Extra>(()=>screenCore.cleanExtra(null,core.day())),[planSeed,setPlanSeed]=useState<PlanSeed|null>(null),[planVisit,setPlanVisit]=useState(0);
 const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
 const [walletCards,setWalletCards]=useState<WalletCard[]>([]),[walletStar,setWalletStar]=useState(''),[selectedPrograms,setSelectedPrograms]=useState<string[]>([]);
 const [businessWorkspace,setBusinessWorkspace]=useState<BusinessWorkspace>(()=>businessCore.cleanWorkspace(null));
 const [authProfile,setAuthProfile]=useState<AuthProfile|null>(null);
 const [authRestoring,setAuthRestoring]=useState(true),[authIssue,setAuthIssue]=useState('');
 const [portalLook,setPortalLook]=useState(false);
 const [portal,setPortal]=useState(()=>openAccounts&&Platform.OS==='web'&&/[?&]empresas\b/.test(globalThis.location?.search||''));
 const authGeneration=useRef(0),authBusy=useRef(false),authMounted=useRef(false);
 const changeAuthProfile=(profile:AuthProfile|null)=>{authGeneration.current++;setAuthProfile(profile);setAuthIssue('');setAuthRestoring(false)};
 const restoreAuth=React.useCallback(async()=>{
  if(authBusy.current)return;
  const generation=++authGeneration.current;
  authBusy.current=true;setAuthRestoring(true);setAuthIssue('');setAuthProfile(null);
  // En la web, Google recarga la página: aquí se termina de entrar o de eliminar la cuenta.
  const back=authConfigured&&googleNative.takeReturn?googleNative.takeReturn():null;
  if(back&&!back.cancelled){
   if(back.error===undefined&&back.portal)setPortal(true);
   setTab('Mi cuenta');
   try{
    if(back.error!==undefined)throw Object.assign(Error(),{code:back.error});
    if(back.intent==='login'){const token=back.token;await authSession.google(async()=>token,back.remember)}
    else{const gone=await authSession.deleteGoogle(back.uid,back.token);Alert.alert('Tu cuenta se eliminó',gone.cleared?'Lo guardado en este navegador sigue aquí.':'No se pudo borrar la sesión guardada en este navegador. Borra los datos del sitio.')}
   }catch(e){Alert.alert(back.error===undefined&&back.intent==='delete'?'No se eliminó tu cuenta':'No se pudo entrar con Google',authCore.errorText((e as {code?:string})?.code||'REQUEST_FAILED'))}
  }
  try{const profile=authConfigured?await authSession.restore():null;if(authMounted.current&&generation===authGeneration.current)setAuthProfile(profile)}
  catch(e){if(authMounted.current&&generation===authGeneration.current)setAuthIssue(authCore.errorText((e as {code?:string})?.code||'REQUEST_FAILED'))}
  finally{authBusy.current=false;if(authMounted.current&&generation===authGeneration.current)setAuthRestoring(false)}
 },[]);
 useEffect(()=>{authMounted.current=true;void restoreAuth();return()=>{authMounted.current=false}},[restoreAuth]);
 const [onboarding,setOnboarding]=useState<OnboardingPreference>(()=>onboardingCore.clean(null)),[onboardingOpen,setOnboardingOpen]=useState(false);
 useEffect(()=>{
  if(!authProfile)return;
  const expire=()=>{if(Date.now()>=authProfile.expiresAt)void restoreAuth()};
  const timer=setTimeout(expire,Math.max(0,authProfile.expiresAt-Date.now()));
  const listener=AppState.addEventListener('change',state=>{if(state==='active')expire()});
  return()=>{clearTimeout(timer);listener.remove()};
 },[authProfile,restoreAuth]);
 const [walletProgramKind,setWalletProgramKind]=useState<Program['kind']>('municipal');
 const [walletScreen,setWalletScreen]=useState<'cards'|'programs'|'campaigns'>('cards'),[walletVisit,setWalletVisit]=useState(0);
 const [walletProgramId,setWalletProgramId]=useState(''),[walletSearchOrigin,setWalletSearchOrigin]=useState(false);
 // Una sola puerta para lo guardado y para las copias: primero se limpia todo y recién después se aplica.
 const load=(data:any)=>{
  const cleanBanks:string[]=Array.isArray(data.banks)?[...new Set<string>(data.banks.filter((x:unknown)=>typeof x==='string'&&banksAll.includes(x)))]:[];
  const cleanCards=wallet.cleanCards(data.walletCards,cleanBanks),cleanDaily=dailyCore.clean(data.daily);
  const clean={
   saved:Array.isArray(data.saved)?[...new Set<string>(data.saved.filter((x:unknown)=>typeof x==='string'))]:[],
   memberSaved:experience.cleanMemberFavorites(data.memberSaved,programs,programCampaigns,publishedConvenios),
   star:typeof data.walletStar==='string'&&wallet.deck(cleanCards,cleanBanks,'').some(c=>wallet.key(c)===data.walletStar)?data.walletStar:'',
   programs:Array.isArray(data.selectedPrograms)?wallet.cleanProgramIds(programs,data.selectedPrograms):[],
   theme:data.theme===undefined?'system' as const:themeCore.cleanTheme(data.theme),
   gogo:gogoCore.clean(data.gogo),
   entries:screenCore.cleanEntries(data.entries),
   extra:screenCore.cleanExtra(data.extra,core.day()),
   schedule:assistantCore.cleanSchedule(data.shoppingSchedule,cleanDaily.items),
   compare:personalCore.cleanCompare(data.compareIds,all),
   history:searchCore.cleanHistory(data.searchHistory,all),
   watch:watchCore.observe(watchCore.clean(data.watch),all,core.day()),
   subscriptions:subscriptionCore.cleanSubscriptions(data.subscriptions,core.day()),
   onboarding:onboardingCore.clean(data.onboarding)
  };
  setSaved(clean.saved);setMemberSaved(clean.memberSaved);setBanks(cleanBanks);setWalletCards(cleanCards);setWalletStar(clean.star);setSelectedPrograms(clean.programs);
  setTheme(clean.theme);setGogo(clean.gogo);setEntries(clean.entries);setExtra(clean.extra);setDaily(cleanDaily);setShoppingSchedule(clean.schedule);
  setCompareIds(clean.compare);setSearchHistory(clean.history);setWatch(clean.watch);setSubscriptions(clean.subscriptions);setOnboarding(clean.onboarding);
 };
 const snapshot=()=>({theme,gogo,saved,banks,entries,walletCards,walletStar,selectedPrograms,extra,subscriptions,memberSaved,businessWorkspace,onboarding,daily,compareIds,searchHistory,watch,shoppingSchedule:assistantCore.cleanSchedule(shoppingSchedule,daily.items)});
 useEffect(()=>{let active=true;AsyncStorage.getItem(key).then(raw=>{
   if(!active||!raw)return;const data=JSON.parse(raw);
   load(data);
   setBusinessWorkspace(businessCore.cleanWorkspace(data.businessWorkspace));
 }).catch(()=>{if(active)setStorageError(true)}).finally(()=>{if(active)setReady(true)});return()=>{active=false};},[]);
 useEffect(()=>{if(ready&&!storageError)AsyncStorage.setItem(key,JSON.stringify(snapshot())).catch(()=>setStorageError(true));},[ready,theme,gogo,saved,banks,entries,walletCards,walletStar,selectedPrograms,extra,subscriptions,memberSaved,businessWorkspace,onboarding,daily,compareIds,searchHistory,watch,shoppingSchedule,storageError]);
 useEffect(()=>{const timer=setInterval(()=>setToday(core.day()),15000);return()=>clearInterval(timer)},[]);
 useEffect(()=>setLimit(15),[q,bank,cats,mine,ranking,onlyToday,card,tab]);
 const live=useMemo(()=>all.filter(o=>core.eligible(o,today)),[today]);
 const rows=useMemo(()=>{if(shoppingCategory&&!cats.length)return [];const selected=core.select(all,{q,bank,categories:cats,mine,banks,onlyToday,ranking,card},today).filter(o=>!mine||wallet.matchesWallet(o,banks,walletCards));return ranking?selected:experience.orderDiscovery(q.trim()?selected:discovery.showcase(selected,today),extra.interests,today)},[q,bank,cats,mine,banks,onlyToday,ranking,card,today,walletCards,extra.interests,shoppingCategory]);
 const week=useMemo(()=>discovery.buildWeek(all,today,banks,walletCards,saved,extra.interests),[today,banks,walletCards,saved,extra.interests]);
 const recommendations=useMemo(()=>personalCore.recommendations(week,today,daily.items),[week,today,daily.items]);
 const comparisons=useMemo(()=>personalCore.comparison(all,compareIds,today),[compareIds,today]);
 const habits=useMemo(()=>assistantCore.habits(entries,today),[entries,today]);
 const personalCalendar=useMemo(()=>assistantCore.calendar(week,today,daily.items,habits),[week,today,daily.items,habits]);
 const schedule=useMemo(()=>assistantCore.cleanSchedule(shoppingSchedule,daily.items),[shoppingSchedule,daily.items]);
 const assistantPending=schedule.filter(x=>daily.items.some(i=>i.id===x.itemId&&!i.done)).length;
 const gogoProgress=useMemo(()=>gogoCore.achievements({saved,schedule,goal:daily.goal}),[saved,schedule,daily.goal]);
 const gogoActive=useMemo(()=>gogoCore.reconcile(gogo,gogoProgress),[gogo,gogoProgress]);
 // Reconcile newly earned accessories once, before persistence effects run.
 // Keep previous unlocks when the user later removes an item or changes a goal.
 if(ready&&!storageError&&gogoActive.unlocked.length!==gogo.unlocked.length)setGogo(gogoActive);
 const currentWeek=useMemo(()=>personalCore.weekly(entries,today),[entries,today]);
 const followed=!!detail&&watch.follows.some(f=>f.key===watchCore.merchantKey(detail));
 const nextPlanDate=detail?discovery.planDate(week,detail.id,detailDate):null;
 const personal=useMemo(()=>myBenefits(live,programs,programCampaigns,publishedConvenios,banks,walletCards,selectedPrograms,today),[live,banks,walletCards,selectedPrograms,today]);
 const monthSummary=useMemo(()=>screenCore.summarize(entries,extra.budgets,extra.incomes,today.slice(0,7)),[entries,extra.budgets,extra.incomes,today]);
 const gogoActual=useMemo(()=>assistantCore.statistics(entries,today,'month')?.saved||0,[entries,today]);
 const smartTips=useMemo(()=>gogoCore.smartTips({today,schedule,items:daily.items,offers:all,saved,recommendations,goal:daily.goal,actual:gogoActual}),[today,schedule,daily.items,saved,recommendations,daily.goal,gogoActual]);
 const gogoTip=gogoCore.message({pending:assistantPending,opportunities:personalCalendar.find(d=>d.date===today)?.items.length||0,goal:daily.goal,actual:gogoActual});
 const filtered=!!shoppingCategory||!!q.trim()||!!bank||cats.length>0||onlyToday||!!card||mine||ranking;
 const top=ready&&week[0]?discovery.highlight(week[0].items):null,displayRows=!filtered&&top?rows.filter(o=>o.id!==top.offer.id):rows;
 // Inicio muestra seis para dejar a la vista el resto; al pedir más, se abre la lista completa.
 const brief=!filtered&&limit===15,shown=brief?(wide?9:6):limit;
 const watchBuckets=useMemo(()=>watchCore.personalized({rows:all,state:watch,today,banks,cards:walletCards,interests:extra.interests,saved}),[watch,today,banks,walletCards,extra.interests,saved]);
 const alerts=useMemo(()=>ready?watchCore.combine(dailyCore.notices(all,saved,extra.plans,memberSaved,programs,programCampaigns,publishedConvenios,today),watchBuckets,watch,today):[],[ready,saved,extra.plans,memberSaved,today,watchBuckets,watch]);
 const unread=useMemo(()=>dailyCore.unread(daily,alerts,today),[daily,alerts,today]);
 const visibleBanks=(banks.length?banks:bankOrder).filter(b=>banksAll.includes(b)).slice(0,5);
 // Aviso breve con «Deshacer». Se anuncia también a los lectores de pantalla.
 const notify=(text:string,undo:()=>void)=>{if(toastTimer.current)clearTimeout(toastTimer.current);setToast({text,undo});toastTimer.current=setTimeout(()=>setToast(null),5000)};
 const open=(o:Benefit,date?:string)=>{count('bank',o.bank);const day=core.day();if(ready&&!storageError&&core.eligible(o,day)&&o.start<=day&&o.end>=day)setGogo(v=>gogoCore.recordMission(v,'conditions',day));if(ready&&!storageError)setSearchHistory(v=>{const next=searchCore.rememberView(v,o,today);return tab==='Buscar'&&core.eligible(o,today)?searchCore.rememberQuery(next,globalQuery):next});setDetail(o);setDetailDate(date||'');setSheet('detail')};
 const save=(id:string)=>{if(!ready)return;const had=saved.includes(id);setSaved(v=>toggle(v,id));notify(had?'Quitado de favoritos':'Guardado en favoritos',()=>setSaved(v=>v.includes(id)===had?v:toggle(v,id)))};
 const flipMember=(id:string)=>setMemberSaved(v=>experience.cleanMemberFavorites(toggle(v,id),programs,programCampaigns,publishedConvenios));
 const toggleMember=(id:string)=>{if(!ready)return;notify(memberSaved.includes(id)?'Quitado de favoritos':'Guardado en favoritos',()=>flipMember(id));flipMember(id)};
 const reset=()=>{setShoppingCategory('');setQ('');setBank('');setCats([]);setMine(false);setRanking(false);setOnlyToday(false);setCard('')};
 const filterBank=(b:string)=>{setBank(v=>v===b?'':b);setTab('Inicio');setMine(false)};
 const goTab=(t:Tab)=>{if(t==='Resumen semanal'&&tab!==t)setWeeklyOrigin(tab==='Asistente de ahorro'?tab:'Mi ahorro');if(ready&&!storageError&&(t==='Lista de compras'||t==='Resumen semanal'))setGogo(v=>gogoCore.recordMission(v,t==='Lista de compras'?'list':'weekly',core.day()));setTab(t);setSavingsMonth('');setSheet(null);setShoppingCategory('');if(t!=='Favoritos')setPlanSeed(null);if(t==='Favoritos'&&tab!=='Favoritos'){setFavoriteView('bank');setPlanSeed(null)};if(t==='Billetera'){setWalletProgramId('');setWalletSearchOrigin(false);setWalletScreen('cards');setWalletVisit(v=>v+1);scroll.current?.scrollTo({y:0,animated:false})}if(t==='Mis beneficios'){setBenefitsQuery('');setBenefitsVisit(v=>v+1)}if(t==='Mi ahorro'&&tab!=='Mi ahorro'){setSavingsSeed(null);setSavingsStartPurchase(false)}};
 const openWatch=(mode:WatchMode='following',origin:'Inicio'|'Favoritos'|'Mi cuenta'|'Buscar'|'Avisos'='Inicio',event:WatchEvent|null=null)=>{setWatchOrigin(origin);setWatchMode(mode);setWatchEvent(event);setWatchVisit(v=>v+1);goTab('Siguiendo')};
 const toggleWatch=(id:string)=>{if(!ready||storageError)return;const result=watchCore.toggle(watch,id,all,today);if(result.status==='full'){Alert.alert('Límite de comercios','Deja de seguir uno para seguir otro.');return}if(result.status==='unavailable'){Alert.alert('Comercio por verificar','Selecciona una ficha con revisión reciente.');return}setWatch(v=>watchCore.toggle(v,id,all,today).state)};
 const setWatchPref=(pref:keyof WatchPrefs,value:boolean)=>{if(ready&&!storageError)setWatch(v=>({...v,prefs:{...v.prefs,[pref]:value}}))};
 const goGlobalSearch=(initial='')=>{setGlobalQuery(initial);setGlobalScope('all');setGlobalMine(false);goTab('Buscar')};
 const openProgramFromSearch=(program:Program)=>{setWalletProgramKind(program.kind);setWalletProgramId(program.id);setWalletSearchOrigin(true);setWalletScreen('programs');setWalletVisit(v=>v+1);setTab('Billetera');setSheet(null)};
 const goCompare=()=>{if(tab!=='Comparador'){setCompareOrigin(tab==='Para ti'||tab==='Buscar'?tab:'Inicio')}goTab('Comparador')};
 const toggleCompare=(id:string)=>{
  if(!ready||storageError)return;
  const change=personalCore.toggleCompare(compareIds,id,all,today);
  if(change.status==='full'){Alert.alert('Comparador completo','Quita un descuento para comparar otro.',[{text:'Cancelar',style:'cancel'},{text:'Ver comparador',onPress:goCompare}]);return}
  if(change.status==='unavailable'){Alert.alert('Descuento por verificar','Elige uno revisado esta semana.');return}
  setCompareIds(v=>personalCore.toggleCompare(v,id,all,today).ids);
 };
 const goAgenda=(scope:AgendaScope,origin:AgendaOrigin)=>{setAgendaScope(scope);setAgendaOrigin(origin);setAgendaVisit(v=>v+1);goTab('Agenda')};
 const goShopping=()=>{reset();setShoppingOrigin('Inicio');goTab('Lista de compras')};
 const goAssistantList=()=>{reset();setShoppingOrigin('Asistente de ahorro');goTab('Lista de compras')};
 const openMission=(id:GogoMissionId)=>{if(id==='list')goAssistantList();else if(id==='weekly')goTab('Resumen semanal');else{reset();goTab('Inicio')}};
 const returnToShopping=()=>{reset();goTab('Lista de compras')};
 const openGogoTip=(tip:GogoSmartTip)=>{
  if(!ready||storageError)return;
  if(tip.action==='list'){goAssistantList();return}
  if(tip.action==='savings'){goTab('Mi ahorro');return}
  if(tip.action==='offer'){
   const offer=all.find(o=>o.id===tip.offerId);
   if(offer&&core.eligible(offer,today)&&core.availability(offer,today).today)open(offer);else goTab('Asistente de ahorro');
  }
 };
 const goAssistantPlans=()=>{goTab('Favoritos');setFavoriteView('plans');setPlanSeed(null);setPlanVisit(v=>v+1)};
 const schedulePurchase=(id:string,date:string)=>{
  if(!ready||storageError)return;
  const next=assistantCore.scheduleFor(shoppingSchedule,daily.items,id,date,today);
  if(!next){Alert.alert('No se pudo programar','Elige un artículo pendiente y una fecha en los próximos siete días.');return}
  setShoppingSchedule(v=>assistantCore.scheduleFor(v,daily.items,id,date,today)||v);
 };
 const browseShopping=(category:string)=>{reset();goTab('Inicio');setCats(catsAll.filter(c=>screenCore.bucket(c)===category));setShoppingCategory(category);scroll.current?.scrollTo({y:0,animated:false})};
 const openNotice=(n:Notice)=>{
  if(ready&&!storageError)setDaily(v=>dailyCore.read(v,[n.id],today));
  if(n.kind==='watch'){if(n.watchEvent)openWatch('alert','Avisos',n.watchEvent);return}
  if(n.kind==='agenda'){goAgenda('favorites','Favoritos');return}
  if(n.kind==='offer'){const o=all.find(x=>x.id===n.offerId);if(o)open(o);return}
  goTab('Favoritos');setPlanSeed(null);setFavoriteView(n.kind);setPlanVisit(v=>v+1);scroll.current?.scrollTo({y:0,animated:false});
 };
 const goBenefitsWithQuery=()=>{goTab('Mis beneficios');setBenefitsQuery(q.trim())};
 const goQuickPurchase=()=>{goTab('Mi ahorro');setSavingsSeed(null);setSavingsStartPurchase(true);setSavingsVisit(v=>v+1)};
 const goNearby=(focus:Benefit|null=null)=>{setNearbyFocus(focus);goTab('Cerca de ti')};
 const goStatement=(origin:'Inicio'|'Mi ahorro')=>{setStatementOrigin(origin);goTab('Subir cartola')};
 const goImported=(month:string)=>{goTab('Mi ahorro');setSavingsMonth(month);setSavingsVisit(v=>v+1)};
 const goToday=()=>{reset();setOnlyToday(true);goTab('Inicio');scroll.current?.scrollTo({y:0,animated:false})};
 // La bienvenida se abre sola una vez, solo si la app está vacía. Quien ya la usa conserva la tarjeta de Inicio.
 const welcomed=useRef(false);
 useEffect(()=>{
  if(!ready||storageError||welcomed.current)return;
  welcomed.current=true;
  if(onboardingCore.shouldWelcome(onboarding,[banks,saved,entries,extra.incomes,selectedPrograms]))setOnboardingOpen(true);
 },[ready]);
 const countToday=React.useCallback((names:string[])=>{const set=new Set(names);return live.filter(o=>set.has(o.bank)&&core.availability(o,today).today).length},[live,today]);
 const openOnboarding=()=>{if(ready&&!storageError){setSheet(null);setOnboardingOpen(true)}};
 const chooseAudience=(audience:Audience)=>setOnboarding(v=>({...v,audience}));
 const finishOnboarding=(draft:OnboardingDraft)=>{
   if(!ready||storageError){setOnboardingOpen(false);return}
   if(draft.audience==='personas'){
     setBanks(v=>onboardingCore.mergeIds(v,draft.banks,banksAll));
     setSelectedPrograms(v=>wallet.cleanProgramIds(programs,onboardingCore.mergeIds(v,draft.programs,programs.map(o=>o.id))));
     setExtra(v=>({...v,interests:onboardingCore.mergeIds(v.interests,draft.interests,screenCore.CATEGORIES)}));
   }
   setOnboarding(v=>onboardingCore.finish(v,draft.audience));setOnboardingOpen(false);
   reset();goTab(draft.audience==='negocios'?'Mi cuenta':'Inicio');if(draft.audience==='personas'&&countToday([...banks,...draft.banks])){setMine(true);setOnlyToday(true)}
   scroll.current?.scrollTo({y:0,animated:false});
 };
 const skipOnboarding=()=>{if(ready&&!storageError)setOnboarding(v=>onboardingCore.skip(v));setOnboardingOpen(false)};
 const goSavingsFromOffer=(o:Benefit,mode:OfferContext['mode'])=>{const context=experience.offerContext(o,today,mode);if(!context)return;setSavingsSeed(context);setSavingsStartPurchase(false);setSavingsVisit(v=>v+1);setTab('Mi ahorro');setSheet(null);setPlanSeed(null)};
 const openPrograms=(kind:Program['kind'])=>{setWalletProgramId('');setWalletSearchOrigin(false);setWalletProgramKind(kind);setTab('Billetera');setSheet(null);setWalletScreen('programs');setWalletVisit(v=>v+1)};
 const goalCard=<GoalCard p={p} target={daily.goal} actual={monthSummary.saved} setGoal={goal=>setDaily(v=>({...v,goal}))}/>;
 const [toast,setToast]=useState<{text:string;undo:()=>void}|null>(null),toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(toastTimer.current)clearTimeout(toastTimer.current)},[]);
 useBack({tab,sheet},v=>{setSheet(null);if(v.tab!==tab)goTab(v.tab as Tab)});
 const [moreTerms,setMoreTerms]=useState(false),[moreLocales,setMoreLocales]=useState(false),[moreOptions,setMoreOptions]=useState(false),[problem,setProblem]=useState('');
 useEffect(()=>{setMoreTerms(false);setMoreLocales(false);setMoreOptions(false);setProblem('')},[detail?.id,sheet]);
 const membership=useMemo(()=>wallet.homeMembership(programs,selectedPrograms,programCampaigns,publishedConvenios,today),[selectedPrograms,today]);
 // Con una tarjeta guardada abre su ficha; con varias, la billetera; sin ninguna, el directorio.
 const goMembership=()=>{
  const program=programs.find(x=>x.id===membership.id);
  if(program){openProgramFromSearch(program);setWalletSearchOrigin(false);return}
  if(membership.count||selectedPrograms.length)goTab('Billetera');else openPrograms('municipal');
 };
 const addWalletCard=(c:WalletCard)=>{
   setBanks(v=>v.includes(c.bank)?v:[...v,c.bank]);
   if(c.type){setWalletCards(v=>wallet.cleanCards([...v,c],banksAll));if(walletStar===wallet.key({...c,type:'',network:'',tier:'',plan:''}))setWalletStar(wallet.key(c));}
 };
 const removeWalletCard=(c:WalletCard)=>{
   if(c.type)setWalletCards(v=>v.filter(x=>wallet.key(x)!==wallet.key(c)));
   else {setBanks(v=>v.filter(b=>b!==c.bank));setWalletCards(v=>v.filter(x=>x.bank!==c.bank));}
   if(walletStar===wallet.key(c))setWalletStar('');
 };
 const browseWalletBank=(b:string)=>{reset();setBank(b);setMine(true);setTab('Inicio');setSheet(null);};
 const moveWalletCard=(c:WalletCard,delta:number)=>{setWalletCards(v=>{const i=v.findIndex(x=>wallet.key(x)===wallet.key(c));const j=i+delta;if(i<0||j<0||j>=v.length)return v;const next=[...v];[next[i],next[j]]=[next[j],next[i]];return next;});};
 const renderCoupon=(o:Benefit)=><Coupon key={o.id} o={o} p={p} day={today} saved={saved.includes(o.id)} onOpen={()=>open(o)} onSave={()=>save(o.id)}/>;
 const renderAgendaItem=(item:Pick<AgendaItem,'offer'|'favorite'>,date:string)=><Coupon key={item.offer.id} o={item.offer} p={p} day={today} calendarDate={date} saved={item.favorite} onOpen={()=>open(item.offer,date)} onSave={()=>save(item.offer.id)}/>;
 const activeTab=tab==='Agenda'?(agendaOrigin==='Mis beneficios'?'Billetera':agendaOrigin):tab==='Mis beneficios'?'Billetera':tab==='Siguiendo'?(watchOrigin==='Mi cuenta'?'Mi cuenta':watchOrigin==='Favoritos'?'Favoritos':'Inicio'):tab==='Resumen semanal'||tab==='Asistente de ahorro'||tab==='Subir cartola'?'Mi ahorro':tab==='Lista de compras'||tab==='Para ti'||tab==='Comparador'||tab==='Buscar'||tab==='Cerca de ti'?'Inicio':tab;
 const hint=(str:string)=><Label p={p} style={{color:p.muted,lineHeight:20}}>{str}</Label>;
 const chips=(items:string[],value:string,onChange:(v:string)=>void)=><View style={styles.wrap}>{items.map(x=><Button key={x} p={p} title={x} active={value===x} onPress={()=>onChange(value===x?'':x)}/>)}</View>;

 const scenery=<FestiveScene p={p} width={wide?screen.width-236:screen.width}/>;
 const topColor=p.craft?p.bg:p.headerGradient[0];useEffect(()=>pageColor(topColor),[topColor]);useEffect(()=>alertColors(p),[p]);
 // En teléfonos el color parte bajo la hora, para no cortar la barra de Safari. En computador nace desde el borde superior.
 const glow=wide?{colors:[p.headerGradient[2],p.headerGradient[3],p.bg] as const,locations:[0,.35,1] as const,height:340}:{colors:p.headerGradient,locations:[0,.18,.38,.55,.77,1] as const,height:300};
 const background=p.craft?scenery:<><LinearGradient pointerEvents="none" colors={glow.colors} locations={glow.locations} start={{x:.5,y:0}} end={{x:.5,y:1}} style={{position:'absolute',top:0,left:0,right:0,height:glow.height}}/>{!!p.scene&&scenery}</>;
 // Solo la cuenta de empresas sigue en una columna: es un formulario por pasos.
 const wideTab=tab!=='Mi cuenta'||openBeta||onboarding.audience==='personas';
 const sideMore:SideItem[]=[
  {id:'Buscar',label:'Buscar',icon:'search',onPress:()=>goGlobalSearch()},
  {id:'Cerca de ti',label:'Cerca de ti',icon:'pin',onPress:()=>goNearby()},
  {id:'Subir cartola',label:'Subir cartola',icon:'upload',onPress:()=>goStatement('Mi ahorro')},
  {id:'Mis beneficios',label:'Mis beneficios',icon:'benefits',onPress:()=>goTab('Mis beneficios')},
  {id:'Agenda',label:'Agenda',icon:'calendar',onPress:()=>goAgenda('all','Inicio')},
  {id:'Lista de compras',label:'Lista de compras',icon:'cart',onPress:goShopping},
 ].map(x=>({...x,active:x.id===tab} as SideItem));
 const inMore=sideMore.some(x=>x.active);
 const sidebar=wide&&<Sidebar p={p} logo={<SvgXml xml={logoXml} width={138} height={47}/>} main={tabs.map(t=>({id:t.label,label:t.label,icon:t.icon,active:!inMore&&t.label===activeTab,onPress:()=>goTab(t.label)}))} more={sideMore} footer={[{id:'notices',label:'Avisos',icon:'bell',badge:unread.length,onPress:()=>setSheet('notices')},{id:'menu',label:'Más opciones',icon:'more',onPress:()=>setSheet('menu')}]}/>;
 // Mientras la persona se desplaza, Gogo se aparta hacia el borde; al detenerse, vuelve.
 const tuckGogo=()=>{
  if(!gogoActive.floating)return;
  const move=(toValue:number)=>gogoActive.motion?Animated.timing(gogoTuck,{toValue,duration:180,useNativeDriver:Platform.OS!=='web',isInteraction:false}).start():gogoTuck.setValue(toValue);
  if(tuckTimer.current)clearTimeout(tuckTimer.current);else move(1);
  tuckTimer.current=setTimeout(()=>{tuckTimer.current=null;move(0)},700);
 };
 useDialogName(sheet==='detail'?'Beneficio':sheet==='filters'?'Filtros':sheet==='categories'?'Categorías':sheet==='notices'?'Avisos':sheet==='appearance'?'Apariencia':sheet==='gogo'?'Gogo':'Menú',sheet!==null);
 const content=<ScrollView {...mainArea} ref={scroll} key={tab} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onScroll={tuckGogo} scrollEventThrottle={100} contentContainerStyle={{paddingTop:insets.top+(wide?28:8),paddingBottom:insets.bottom+(wide?40:89)+(gogoActive.floating?62:0),paddingHorizontal:wide?28:14,gap:wide?16:12,maxWidth:wide?(wideTab?1400:800):700,width:'100%',alignSelf:'center'}}>
   {!wide&&<View style={[styles.row,{justifyContent:'space-between'}]}>
    <SvgXml xml={logoXml} width={tab==='Inicio'?145:111} height={tab==='Inicio'?50:38}/>
    <View style={[styles.row,{gap:8}]}>
     <Pressable accessibilityRole="button" accessibilityLabel={'Avisos'+(unread.length?' · '+unread.length+' sin leer':'')} onPress={()=>setSheet('notices')} style={[styles.circle,{backgroundColor:p.surface,borderColor:p.line}]}><RefIcon name="bell" color={p.ink} size={22}/>{unread.length>0&&<View style={{position:'absolute',top:7,right:8,width:7,height:7,borderRadius:4,backgroundColor:p.gold}}/>}</Pressable>
     <Pressable accessibilityRole="button" accessibilityLabel="Menú" onPress={()=>setSheet('menu')} style={[styles.circle,{backgroundColor:p.surface,borderColor:p.line}]}><RefIcon name="more" color={p.ink} size={22}/></Pressable>
    </View>
   </View>}
   {storageError&&hint('No se pudo guardar o cargar tu configuración local.')}
   {tab==='Inicio'&&!ready&&<HomeSkeleton p={p}/>}
   {tab==='Inicio'&&ready&&<>
    <View style={{gap:4}}><Text accessibilityRole="header" {...headingLevel(1)} style={{fontSize:24,fontWeight:'800',letterSpacing:-.7,color:p.ink}}><CrayonLetters>{extra.name?'Hola, '+extra.name.trim().split(/\s+/)[0]:'Ahorrar se siente bien.'}</CrayonLetters></Text>{!!extra.name&&<Text style={{fontSize:13,color:p.muted}}>Ahorrar se siente <Text style={{color:p.gold,fontWeight:'800'}}>bien.</Text></Text>}</View>
    {!!shoppingCategory&&<Panel p={p} style={{gap:6}}><NavigationRow p={p} icon="cart" title="Volver a mi lista" subtitle="Consulta categorías y condiciones" onPress={returnToShopping}/><Hint p={p}>No confirma descuentos de los artículos concretos.</Hint></Panel>}
    {!filtered&&!shoppingCategory&&<SeasonalGreeting p={p}/>}
    <View style={[styles.row,{gap:9}]}>
     {!filtered?<Pressable accessibilityRole="button" accessibilityLabel="Buscar en todo SaleGo" onPress={()=>goGlobalSearch()} style={[styles.search,{backgroundColor:p.input,borderColor:p.line}]}><RefIcon name="search" color={p.muted} size={19}/><Label p={p} style={{flex:1,color:p.muted,fontSize:13}}>Buscar en todo SaleGo</Label></Pressable>:<View style={[styles.search,{backgroundColor:p.input,borderColor:p.line}]}><RefIcon name="search" color={p.muted} size={19}/><TextInput accessibilityLabel="Buscar beneficios" value={q} onChangeText={setQ} placeholder="Buscar en resultados bancarios" placeholderTextColor={p.muted} style={{flex:1,minWidth:0,color:p.ink,fontSize:13}}/>{!!q&&<Pressable accessibilityLabel="Limpiar búsqueda" onPress={()=>setQ('')}><Icon name="close-circle" p={p} size={19}/></Pressable>}</View>}
     <Pressable accessibilityRole="button" accessibilityLabel="Filtrar beneficios" onPress={()=>setSheet('filters')} style={[styles.circle,{width:41,height:41,borderRadius:23,backgroundColor:p.surface,borderColor:p.line}]}><RefIcon name="filter" color={p.ink} size={19}/></Pressable>
    </View>
    <View style={{flexDirection:'row',gap:7}}>
     {categories.map(c=>{const active=c.values.some(v=>cats.includes(v))||(c.label==='Más'&&cats.some(v=>!categories.some(k=>k.values.includes(v))));return <Pressable key={c.label} accessibilityRole="button" accessibilityState={{selected:active}} onPress={()=>c.label==='Más'?setSheet('categories'):setCats(active?[]:c.values)} style={{flex:1,alignItems:'center',gap:6}}>
      <View style={{height:48,width:'100%',borderRadius:13,borderWidth:1,borderColor:active?p.gold:p.line,backgroundColor:active?p.active:p.surface,flexDirection:'row',gap:10,alignItems:'center',justifyContent:'center'}}><RefIcon name={c.icon} color={active?p.gold:p.ink} size={23}/>{wide&&<Text style={{color:active?p.gold:p.ink,fontSize:14,fontWeight:'700'}}>{c.label}</Text>}</View>
      {!wide&&<Text adjustsFontSizeToFit numberOfLines={1} style={{color:active?p.gold:p.ink,fontSize:11,fontWeight:'700'}}>{c.label}</Text>}</Pressable>})}
    </View>
    <Columns left={<>
    {!filtered&&dailyStatus.failed&&<Panel p={p} style={{gap:0,paddingVertical:3}}><ListRow p={p} first icon="bell" title={Platform.OS==='web'?'Faltan descuentos de Bci':'Faltan descuentos de Bci. Cierra y abre la app para reintentar.'} detail={Platform.OS==='web'?'Reintentar':''} onPress={()=>{if(Platform.OS==='web')globalThis.location?.reload()}}/></Panel>}
    {!filtered&&ready&&<HomeDiscovery total={live.length} p={p} day={week[0]} hasBanks={personal.bankCount>0} mark={b=><BankMark bank={b} size={22} p={p}/>} onOpen={o=>open(o)} onToday={goToday}/>}
    </>} right={<>
    {!filtered&&ready&&<QuickActions p={p} items={[{icon:'pin',title:'Cerca de ti',onPress:()=>goNearby()},{icon:'plus',title:'Anotar',onPress:goQuickPurchase},{icon:'upload',title:'Cartola',onPress:()=>goStatement('Inicio')},{icon:'calendar',title:'Agenda',onPress:()=>goAgenda('all','Inicio')}]}/>}
    {!openBeta&&!filtered&&!shoppingCategory&&<MerchantFeed p={p} today={today} uid={authProfile?.uid||''} onLogin={()=>goTab('Mi cuenta')}/>}
    {!filtered&&<View style={[styles.panel,{backgroundColor:p.surface,borderColor:p.surface,gap:12}]}>
     <View style={[styles.row,{justifyContent:'space-between'}]}><Label p={p} style={styles.heading}>{banks.length?'Tus bancos':'Explora por banco'}</Label><Pressable onPress={()=>setSheet('filters')} accessibilityRole="button" accessibilityLabel="Ver todos los bancos" style={{minHeight:44,justifyContent:'center',marginVertical:-12}}><Label p={p} style={{color:p.gold,fontWeight:'700'}}>Todos →</Label></Pressable></View>
     <View style={{flexDirection:'row',justifyContent:'space-between',gap:6}}>{visibleBanks.map(b=><Pressable key={b} accessibilityRole="button" accessibilityState={{selected:bank===b}} onPress={()=>filterBank(b)} style={{flex:1,minWidth:0,alignItems:'center',gap:7}}>
      <View style={{borderRadius:13,borderWidth:1,borderColor:bank===b?p.gold:'transparent',padding:2}}><BankMark bank={b} size={34} p={p}/></View><Text numberOfLines={1} style={{color:bank===b?p.gold:p.ink,fontSize:10.5,letterSpacing:-.2,textAlign:'center',marginHorizontal:-6}}>{b.replace('Banco de Chile','B. de Chile').replace('BancoEstado','Estado').replace(/^Banco /,'')}</Text>
     </Pressable>)}</View>
     {ready&&<View style={{borderTopWidth:1,borderColor:p.line,marginBottom:-8}}><ListRow p={p} first icon="benefits" title={membership.title} detail={membership.count?copy.plural(membership.count,'beneficio','beneficios'):''} onPress={goMembership}/></View>}
    </View>}
    </>}/>
    {!filtered&&ready&&!storageError&&onboarding.status==='pending'&&<Panel p={p} style={{paddingVertical:4,gap:0}}><NavigationRow p={p} icon="settings" title="Personaliza SaleGo" subtitle="Tus bancos, membresías e intereses en unos pasos" onPress={openOnboarding}/><Pressable accessibilityRole="button" onPress={skipOnboarding} style={{minHeight:44,justifyContent:'center',paddingHorizontal:8,alignSelf:'flex-start'}}><Hint p={p}>Ahora no</Hint></Pressable></Panel>}
    <Segments p={p} value={mine?'mine':onlyToday?'today':ranking?'ranking':'all'} options={[{id:'all',label:'Todos'},{id:'today',label:'Hoy'},{id:'mine',label:'Mis bancos'},{id:'ranking',label:'Ranking'}]} onChange={v=>{if(v==='mine'&&!banks.length){goTab('Billetera');return}setMine(v==='mine');setOnlyToday(v==='today');setRanking(v==='ranking');if(v==='mine')setBank('')}}/>
    {filtered&&<View style={[styles.row,{justifyContent:'space-between',flexWrap:'wrap'}]}><Label p={p} style={{color:p.gold,flex:1}}>{[bank,...cats,onlyToday?'Hoy':'',card,mine?'Mis bancos':'',ranking?'Ranking':'',q?'“'+q+'”':''].filter(Boolean).join(' · ')}</Label><Pressable accessibilityRole="button" onPress={reset} hitSlop={8}><Label p={p} style={{color:p.muted}}>Limpiar ×</Label></Pressable></View>}
    {filtered&&<Button p={p} title={q.trim()?'Buscar en todo SaleGo':'Mis beneficios'} refIcon={q.trim()?'search':'benefits'} onPress={q.trim()?()=>goGlobalSearch(q.trim()):goBenefitsWithQuery}/>}
    {(filtered||live.length>0)&&<View style={[styles.row,{justifyContent:'space-between',gap:8,marginTop:4}]}><Label p={p} style={styles.heading}>{ranking?'Ranking de porcentajes':onlyToday?'Descuentos de hoy':mine?'Tus bancos':filtered?'Resultados':'Explora más descuentos'}</Label><Label p={p} style={{color:p.muted,fontSize:12}}>{displayRows.length} beneficios</Label></View>}
    {ranking&&<Hint p={p}>Porcentaje directo publicado, no ahorro garantizado.</Hint>}
    <Grid>{displayRows.slice(0,shown).map(renderCoupon)}</Grid>
    {!rows.length&&(filtered||live.length>0)&&<Panel p={p}><Head p={p}>Sin beneficios para mostrar</Head><Hint p={p}>{filtered?'Prueba otros filtros.':'No hay descuentos revisados esta semana.'}</Hint>{filtered&&<RButton p={p} title="Limpiar filtros" onPress={reset}/>}<RButton p={p} title="Mis beneficios" onPress={()=>goTab('Mis beneficios')}/></Panel>}
    {displayRows.length>shown&&<Button p={p} title={brief?'Ver los '+displayRows.length+' descuentos':'Mostrar más'} onPress={()=>setLimit(v=>brief?30:v+15)}/>}
    {!filtered&&ready&&!storageError&&!shoppingCategory&&<DailyOverview p={p} daily={daily} actual={monthSummary.saved} onList={goShopping} onSavings={()=>goTab('Mi ahorro')} weekSaved={currentWeek?.saved||0} weekCount={currentWeek?.count||0} onWeekly={()=>goTab('Resumen semanal')} assistantPending={assistantPending} onAssistant={()=>goTab('Asistente de ahorro')} onRecommendations={()=>goTab('Para ti')} compareCount={compareIds.length} onCompare={goCompare}/>}
   </>}
   {tab==='Siguiendo'&&<>
    <Back p={p} to={watchOrigin} onPress={()=>{if(watchOrigin==='Avisos'){goTab('Inicio');setSheet('notices')}else goTab(watchOrigin)}}/>
    <Title p={p}>Avisos y comercios seguidos</Title>
    {ready&&!storageError?<WatchScreen key={watchVisit} p={p} today={today} state={watch} rows={all} buckets={watchBuckets} initialMode={watchMode} event={watchEvent} interests={extra.interests} bankCount={banks.length} onToggle={toggleWatch} onPref={setWatchPref} onInterest={rubric=>setExtra(v=>({...v,interests:toggle(v.interests,rubric)}))} onWallet={()=>goTab('Billetera')} onNotices={()=>setSheet('notices')} renderCoupon={renderCoupon}/>:hint(storageError?'No se pudo acceder al seguimiento local.':'Cargando comercios…')}
   </>}
   {tab==='Buscar'&&<>
    <Back p={p} to="Inicio" onPress={()=>goTab('Inicio')}/>
    <Title p={p}>Buscar</Title>
    {ready?<SearchScreen onFollow={storageError?undefined:()=>openWatch('explore','Buscar')} p={p} today={today} rows={all} banks={banks} cards={walletCards} selected={selectedPrograms} memberSaved={memberSaved} toggleMember={toggleMember} query={globalQuery} setQuery={setGlobalQuery} scope={globalScope} setScope={setGlobalScope} mine={globalMine} setMine={setGlobalMine} history={searchHistory} canStore={!storageError} onHistory={enabled=>{if(!storageError)setSearchHistory(v=>searchCore.setHistory(v,enabled))}} onClearHistory={()=>setSearchHistory(v=>({...v,queries:[],views:[]}))} onRecordQuery={value=>{if(!storageError)setSearchHistory(v=>searchCore.rememberQuery(v,value))}} onProgram={openProgramFromSearch} renderCoupon={renderCoupon} compareIds={compareIds} onCompare={goCompare} onToggleCompare={toggleCompare} onWallet={()=>goTab('Billetera')}/>:hint('Cargando búsqueda…')}
   </>}
   {tab==='Lista de compras'&&<>
    <Back p={p} to={shoppingOrigin} onPress={()=>{reset();goTab(shoppingOrigin)}}/>
    <Title p={p}>Lista de compras</Title>
    {ready&&!storageError?<ShoppingScreen p={p} daily={daily} patch={setDaily} onBrowse={browseShopping} onEdit={()=>scroll.current?.scrollTo({y:0,animated:true})}/>:hint(storageError?'No se pudo acceder a la lista local.':'Cargando lista…')}
   </>}
   {tab==='Para ti'&&<>
    <Back p={p} to="Inicio" onPress={()=>{reset();goTab('Inicio')}}/>
    <Title p={p}>Para ti</Title>
    {ready&&!storageError?<RecommendationsScreen renderItem={r=>renderAgendaItem({offer:r.offer,favorite:saved.includes(r.offer.id)},r.date)} p={p} today={today} items={recommendations} hasPreferences={!!(banks.length||extra.interests.length||saved.length||daily.items.some(x=>!x.done))} membershipCount={personal.counts.municipal+personal.counts.telefonia} compareIds={compareIds} interests={extra.interests} onInterest={interest=>setExtra(v=>({...v,interests:toggle(v.interests,interest)}))} onWallet={()=>goTab('Billetera')} onExplore={()=>{reset();goTab('Inicio')}} onBenefits={()=>goTab('Mis beneficios')} onCompare={goCompare}/>:hint(storageError?'No se pudo acceder a tus preferencias locales.':'Cargando recomendaciones…')}
   </>}
   {tab==='Comparador'&&<>
    <Back p={p} to={compareOrigin} onPress={()=>{if(compareOrigin!=='Buscar')reset();goTab(compareOrigin)}}/>
    <Title p={p}>Comparador</Title>
    {ready&&!storageError?<CompareScreen p={p} rows={all} today={today} ids={compareIds} details={comparisons} onToggle={toggleCompare} onOpen={open} onClear={()=>setCompareIds([])}/>:hint(storageError?'No se pudo acceder a tu selección local.':'Cargando comparador…')}
   </>}
   {tab==='Asistente de ahorro'&&<>
    <Back p={p} to="Mi ahorro" onPress={()=>goTab('Mi ahorro')}/>
    <Title p={p}>Asistente de ahorro</Title>
    {ready&&!storageError?<AssistantScreen p={p} gogo={gogoActive} gogoProgress={gogoProgress} gogoTip={gogoTip} smartTips={smartTips} onSmartTip={openGogoTip} onMission={openMission} onGogo={setGogo} onSavings={()=>goTab('Mi ahorro')} today={today} items={daily.items} schedule={schedule} calendar={personalCalendar} habits={habits} entries={entries} plans={extra.plans} onSchedule={schedulePurchase} onUnschedule={id=>setShoppingSchedule(v=>assistantCore.cleanSchedule(v,daily.items).filter(x=>x.itemId!==id))} onToggle={id=>setDaily(v=>({...v,items:dailyCore.toggle(v.items,id)}))} onList={goAssistantList} onPlans={goAssistantPlans} onOpen={open} onPurchase={goQuickPurchase} onBenefits={()=>goTab('Mis beneficios')}/>:hint(storageError?'No se pudo acceder a tus datos locales.':'Cargando asistente…')}
   </>}
   {tab==='Cerca de ti'&&<>
    <Back p={p} to="Inicio" onPress={()=>goTab('Inicio')}/>
    <Title p={p}>Cerca de ti</Title>
    {ready?<NearbyScreen key={nearbyFocus?.id||''} p={p} today={today} rows={live} banks={banks} cards={walletCards} focus={nearbyFocus} onOpen={open} onWallet={()=>goTab('Billetera')}/>:hint('Cargando mapa…')}
   </>}
   {tab==='Subir cartola'&&<>
    <Back p={p} to={statementOrigin} onPress={()=>goTab(statementOrigin)}/>
    <Title p={p}>Subir cartola</Title>
    {ready&&!storageError?<StatementImport p={p} today={today} entries={entries} incomes={extra.incomes} onAdd={(e,i)=>{setEntries(v=>[...e,...v]);setExtra(v=>({...v,incomes:[...i,...v.incomes]}))}} onUndo={batch=>{setEntries(v=>statementCore.without(v,batch));setExtra(v=>({...v,incomes:statementCore.without(v.incomes,batch)}))}} onDone={goImported} onTop={()=>scroll.current?.scrollTo({y:0,animated:false})}/>:hint(storageError?'No se pudo acceder a tus registros locales.':'Cargando registros…')}
   </>}
   {tab==='Resumen semanal'&&<>
    <Back p={p} to={weeklyOrigin} onPress={()=>goTab(weeklyOrigin)}/>
    <Title p={p}>Resumen semanal</Title>
    {ready?<WeeklyScreen p={p} today={today} entries={entries} onSavings={()=>goTab('Mi ahorro')} onPurchase={goQuickPurchase}/>:hint('Cargando resumen…')}
   </>}
   {tab==='Agenda'&&<>
    <Back p={p} to={agendaOrigin} onPress={()=>goTab(agendaOrigin)}/>
    <Title p={p}>Agenda de beneficios</Title>
    {ready?<AgendaScreen key={agendaVisit} p={p} week={week} initialScope={agendaScope} renderItem={renderAgendaItem} onWallet={()=>goTab('Billetera')} onBenefits={()=>goTab('Mis beneficios')} onExplore={()=>{reset();goTab('Inicio')}}/>:hint('Cargando agenda…')}
   </>}
   {tab==='Billetera'&&<>
    {walletSearchOrigin&&<Back p={p} to="Buscar" onPress={()=>goTab('Buscar')}/>}
    <Title p={p}>Mi billetera</Title>
    <WalletScreen key={walletVisit} onJump={()=>scroll.current?.scrollTo({y:0,animated:false})} initialScreen={walletScreen} initialProgramKind={walletProgramKind} initialProgramId={walletProgramId} ready={ready} p={p} BankMark={BankMark} banks={banks} allBanks={banksAll} cards={walletCards} star={walletStar} selectedPrograms={selectedPrograms} day={today} rows={live}
     onAdd={addWalletCard} onRemove={removeWalletCard} onStar={setWalletStar} onToggleProgram={id=>setSelectedPrograms(v=>wallet.toggleProgram(programs,v,id))} onBrowse={browseWalletBank} onMove={moveWalletCard} renderCoupon={renderCoupon} memberSaved={memberSaved} toggleMember={toggleMember} goBenefits={()=>goTab('Mis beneficios')}/>
   </>}
   {tab==='Mis beneficios'&&<><Back p={p} to="Mi billetera" onPress={()=>goTab('Billetera')}/><Title p={p}>Mis beneficios</Title>{ready?<MyBenefits key={benefitsVisit} onJump={()=>scroll.current?.scrollTo({y:0,animated:false})} initialQuery={benefitsQuery} goAgenda={()=>goAgenda('wallet','Mis beneficios')} p={p} day={today} rows={live} banks={banks} cards={walletCards} selectedPrograms={selectedPrograms} renderCoupon={renderCoupon} goWallet={()=>goTab('Billetera')} memberSaved={memberSaved} toggleMember={toggleMember}/>:hint('Cargando tus beneficios…')}</>}
   {tab==='Favoritos'&&<><Title p={p}>Tus favoritos</Title>{ready?<FavoritesScreen selectedPrograms={selectedPrograms} follows={storageError?undefined:watch.follows.length} goFollows={()=>openWatch('following','Favoritos')} key={planVisit} p={p} all={all} saved={saved} banks={banks} cards={walletCards} today={today} extra={extra} patch={setExtra} renderCoupon={renderCoupon} seed={planSeed} initialView={favoriteView} clearSeed={()=>setPlanSeed(null)} openOffer={open} goAgenda={()=>goAgenda('favorites','Favoritos')} memberSaved={memberSaved} toggleMember={toggleMember} goDiscover={()=>{reset();goTab('Inicio')}} goBenefits={()=>goTab('Mis beneficios')}/>:hint('Cargando favoritos…')}</>}
   {tab==='Mi ahorro'&&<><Title p={p}>Mi ahorro</Title>{ready?<SavingsScreen key={savingsVisit} initialMonth={savingsMonth||undefined} tools={<Panel p={p} style={{gap:0,paddingVertical:3}}>{!storageError&&<ListRow p={p} first icon="upload" title="Subir cartola" onPress={()=>goStatement('Mi ahorro')}/>}{!storageError&&daily.goal===null&&goalCard}<ListRow p={p} first={storageError} icon="calendar" title="Resumen semanal" onPress={()=>goTab('Resumen semanal')}/>{!storageError&&<ListRow p={p} icon="gogo" title="Asistente de ahorro" detail={assistantPending?copy.plural(assistantPending,'pendiente','pendientes'):''} onPress={()=>goTab('Asistente de ahorro')}/>}</Panel>} p={p} today={today} goalCard={!storageError&&daily.goal!==null?goalCard:null} seed={savingsSeed} startPurchase={savingsStartPurchase} openOffer={open} all={all} entries={entries} setEntries={setEntries} extra={extra} patch={setExtra} onJump={y=>scroll.current?.scrollTo({y:Math.max(0,y),animated:true})}/>:hint('Cargando ahorro…')}</>}
   {tab==='Mi cuenta'&&<><Title p={p}>Mi cuenta</Title>{ready?<AccountScreen p={p} backup={!storageError?{snapshot,restore:data=>{const before=snapshot();load(data);notify('Copia recuperada',()=>load(before))}}:undefined} today={today} entries={entries} extra={extra} patch={setExtra} theme={theme} openAppearance={()=>setSheet('appearance')} openGogo={!storageError?()=>setSheet('gogo'):undefined} build={dataset.build} subscriptions={subscriptions} updateSubscriptions={setSubscriptions} authProfile={authProfile} setAuthProfile={changeAuthProfile} authRestoring={authRestoring} authIssue={authIssue} retryAuth={()=>void restoreAuth()} businessWorkspace={businessWorkspace} updateBusiness={setBusinessWorkspace} audience={onboarding.audience} setAudience={chooseAudience} openOnboarding={!storageError?openOnboarding:undefined} onBusinessJump={y=>scroll.current?.scrollTo({y:Math.max(0,y),animated:true})} goWatch={!storageError?()=>openWatch('settings','Mi cuenta'):undefined}/>:hint('Cargando perfil…')}</>}
   {tab!=='Inicio'&&<Label p={p} style={{fontSize:11.7,lineHeight:18,color:p.muted}}>SaleGo es independiente de los bancos. Verifica vigencia, cupos y condiciones en la fuente oficial antes de comprar.</Label>}
  </ScrollView>;

 useEffect(()=>{if(ready)return startUsage(today,!wide)},[ready,today]);
 useEffect(()=>{if(ready&&!portal)count('screen',tab)},[ready,tab,portal]);
 if(portal)return <DrawnProvider p={p}><View key={p.craft?'craft':'normal'} style={{flex:1,backgroundColor:p.bg}}><StatusBar barStyle={dark?'light-content':'dark-content'}/>
  <BusinessPortal p={p} logo={<SvgXml xml={logoXml} width={138} height={47}/>} signedIn={!!authProfile} picking={portalLook} setPicking={setPortalLook} theme={theme} system={system} onTheme={setTheme} background={p.craft?<FestiveScene p={p} width={screen.width}/>:<><LinearGradient pointerEvents="none" colors={glow.colors} locations={glow.locations} start={{x:.5,y:0}} end={{x:.5,y:1}} style={{position:'absolute',top:0,left:0,right:0,height:glow.height}}/>{!!p.scene&&<FestiveScene p={p} width={screen.width}/>}</>} onExit={()=>{globalThis.history?.replaceState(globalThis.history.state,'','/');setPortal(false);setTab('Inicio')}}
   access={<AccountAccess business p={p} profile={authProfile} onProfile={changeAuthProfile} restoring={authRestoring} restoreIssue={authIssue} retryRestore={restoreAuth}/>}/>
 </View></DrawnProvider>;
 return <DrawnProvider p={p}><View key={p.craft?'craft':'normal'} style={{flex:1,backgroundColor:p.bg}}>
  <StatusBar barStyle={dark?'light-content':'dark-content'}/>
  {nativeTabBar?<NativeTabBar p={p} tabs={nativeTabs} active={activeTab} onSelect={key=>{const t=tabs.find(x=>x.label===key);if(t)goTab(t.label)}} background={background}>{content}</NativeTabBar>:<><View style={{flex:1,flexDirection:'row'}}>{sidebar}<View style={{flex:1,minWidth:0}}>{background}{content}</View></View>
  {sheet===null&&<Toast p={p} text={toast?.text||''} bottom={wide?28:insets.bottom+92} onUndo={()=>{toast?.undo();setToast(null)}}/>}
  {!wide&&<TabBarSurface p={p} style={[styles.nav,{bottom:Math.max(9,insets.bottom)}]}>{tabs.map(t=><Pressable key={t.label} accessibilityRole="tab" accessibilityState={{selected:t.label===activeTab}} onPress={()=>goTab(t.label)} style={[styles.navItem,{backgroundColor:t.label===activeTab?p.active:'transparent'}]}><RefIcon name={t.icon} size={22} color={t.label===activeTab?p.gold:p.ink}/><Text numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit style={{fontSize:10.5,color:t.label===activeTab?p.gold:p.ink,fontWeight:'600'}}>{t.label}</Text></Pressable>)}</TabBarSurface>}</>}
  {gogoActive.floating&&ready&&!storageError&&<GogoFloating hidden={!gogoCore.showFloating({screen:tab,enabled:gogoActive.floating,ready:ready&&!storageError,blocked:sheet!==null||onboardingOpen||(tab==='Mi ahorro'&&savingsStartPurchase)})} tuck={gogoTuck} p={p} state={gogoActive} today={today} tips={tab==='Inicio'&&!filtered?smartTips:[]} onTipShown={markGogoTip} onTip={openGogoTip} margins={{top:insets.top+8,bottom:wide?16:Math.max(9,insets.bottom)+72,left:wide?12:insets.left+8,right:insets.right+8}} edgeLeft={wide?236:0} onMove={moveGogo} onOpen={()=>goTab('Asistente de ahorro')} onOptions={()=>setSheet('gogo')}/>}
  {onboardingOpen&&<Onboarding p={p} Mark={BankMark} motion={gogoActive.motion} countToday={countToday} top={insets.top} bottom={insets.bottom} allBanks={banksAll} banks={banks} programs={programs} selectedPrograms={selectedPrograms} allInterests={screenCore.CATEGORIES} interests={extra.interests} onFinish={finishOnboarding} onSkip={skipOnboarding} onClose={skipOnboarding}/>}
  <Modal transparent visible={sheet!==null} animationType="slide" onRequestClose={()=>setSheet(null)}>
   <View style={{flex:1,justifyContent:wide?'center':'flex-end',backgroundColor:'#0008'}}><Pressable accessibilityRole="button" accessibilityLabel="Cerrar ventana" style={wide?StyleSheet.absoluteFill:{flex:1}} onPress={()=>setSheet(null)}/>
    <View style={{...(wide?{width:620,alignSelf:'center',borderBottomLeftRadius:26,borderBottomRightRadius:26}:{}),backgroundColor:p.bg,borderTopLeftRadius:26,borderTopRightRadius:26,borderColor:p.line,borderWidth:1,maxHeight:'83%',paddingBottom:Math.max(insets.bottom,16)}}>
     <View style={[styles.row,{padding:17,justifyContent:'space-between'}]}><Title p={p}>{sheet==='filters'?'Filtrar por':sheet==='categories'?'Categorías':sheet==='notices'?'Tus avisos':sheet==='detail'?'Descuento':sheet==='appearance'?'Apariencia':sheet==='gogo'?'Gogo':'Menú'}</Title><Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={()=>setSheet(null)} style={{width:44,height:44,margin:-8,alignItems:'center',justifyContent:'center'}}><Icon name="close-circle-outline" p={p} size={28}/></Pressable></View>
     <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:16,paddingBottom:16,gap:14}}>
      {sheet==='filters'&&<><Label p={p} style={styles.heading}>Banco</Label>{chips(banksAll,bank,setBank)}<Label p={p} style={styles.heading}>Tipo de tarjeta</Label>{chips(['Crédito','Débito','Prepago'],card,setCard)}<Label p={p} style={styles.heading}>Otros convenios</Label><Button p={p} title="Tarjetas vecinales" icon="location-outline" onPress={()=>openPrograms('municipal')}/><Button p={p} title="Telecomunicaciones" icon="phone-portrait-outline" onPress={()=>openPrograms('telefonia')}/><Label p={p} style={styles.heading}>Disponibilidad</Label><Button p={p} title="Solo hoy" active={onlyToday} onPress={()=>{setOnlyToday(!onlyToday);setMine(false);setRanking(false)}}/><Button p={p} title="Borrar filtros" onPress={reset}/><Button p={p} title={'Ver '+rows.length+' beneficios'} active onPress={()=>setSheet(null)}/></>}
      {sheet==='categories'&&<>{chips(catsAll,cats.length===1?cats[0]:'',c=>{setCats(c?[c]:[]);setSheet(null)})}<Button p={p} title="Todas las categorías" onPress={()=>{setCats([]);setSheet(null)}}/></>}
      {sheet==='menu'&&<>{([
       ['Descuentos',[['search','Buscar',()=>goGlobalSearch()],['pin','Cerca de ti',()=>goNearby()],['benefits','Mis beneficios',()=>goTab('Mis beneficios')],['calendar','Agenda',()=>goAgenda('all','Inicio')],['ranking','Para ti',()=>goTab('Para ti')],['grid','Comparador',goCompare],['store','Comercios seguidos',()=>openWatch()]]],
       ['Tu plata',[['cart','Lista de compras',goShopping],['upload','Subir cartola',()=>goStatement('Inicio')],['gogo','Asistente de ahorro',()=>goTab('Asistente de ahorro')],['wallet','Resumen semanal',()=>goTab('Resumen semanal')]]],
      ] as [string,[RefIconName,string,()=>void][]][]).map(([title,rows])=><View key={title} style={{gap:7}}><Hint p={p}>{title}</Hint><Panel p={p} style={{gap:0,paddingVertical:3}}>{rows.map(([icon,label,go],n)=><ListRow key={label} p={p} icon={icon} title={label} first={!n} onPress={go}/>)}</Panel></View>)}{ready&&<Panel p={p} style={{gap:0,paddingVertical:3}}><ListRow p={p} icon="settings" title="Apariencia" detail={themeCore.themeLabel(theme)} first onPress={()=>setSheet('appearance')}/></Panel>}</>}
      {sheet==='gogo'&&ready&&!storageError&&<GogoSettings p={p} state={gogoActive} onChange={setGogo} onOpen={()=>goTab('Asistente de ahorro')}/>}
      {sheet==='appearance'&&<AppearancePicker p={p} value={theme} system={system} onChange={setTheme}/>}
      {sheet==='notices'&&(ready?<NoticeCenter p={p} alerts={alerts} unreadIds={unread.map(n=>n.id)} paused={watch.prefs.paused} onSettings={!storageError?()=>openWatch('settings','Avisos'):undefined} onReadAll={()=>{if(!storageError)setDaily(v=>dailyCore.read(v,alerts.map(n=>n.id),today))}} onOpen={openNotice}/>:hint('Cargando avisos…'))}
      {sheet==='detail'&&detail&&<>
       <Panel p={p} style={{gap:12}}>
        <Row style={{gap:9}}><BankMark p={p} bank={detail.bank} size={30}/><Label p={p} style={{flex:1,fontWeight:'700',fontSize:15}}>{detail.bank}</Label><View style={{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:11,height:30,borderRadius:15,backgroundColor:p.active}}><View style={{width:7,height:7,borderRadius:4,backgroundColor:core.availability(detail,today).today?p.green:p.muted}}/><Label p={p} style={{fontSize:12.5,fontWeight:'700'}}>{core.availability(detail,today).label}</Label></View></Row>
        <View style={{gap:3}}><Label p={p} style={{fontSize:23,lineHeight:28,fontWeight:'800',letterSpacing:-.6}}>{detail.name.trim()}</Label><Text style={{color:p.gold,fontSize:detail.discount.length>14?25:42,lineHeight:detail.discount.length>14?31:47,fontWeight:'800',letterSpacing:-1}}>{detail.discount}</Text></View>
        <View style={{height:1,backgroundColor:p.line}}/>
        {([['Días',core.daysText(detail,today)],['Horario',(detail.hours||[]).map(h=>h.start+' a '+h.end).join(', ')],['Tarjeta',detail.card],['Tope',core.capText(detail)||'No informado'],['Compra mínima',typeof detail.minimum_clp==='number'&&detail.minimum_clp>0?core.money(detail.minimum_clp):''],['Vigencia',shortDate(detail.start)+' al '+shortDate(detail.end)],['Código',detail.coupon59||detail.coupon_code||detail.promo_code||''],['Fecha elegida',detailDate?shortDate(detailDate):'']] as [string,string][]).filter(x=>x[1]).map(([k,v])=><Row key={k} style={{alignItems:'flex-start',gap:12}}><Label p={p} style={{width:104,fontSize:13,lineHeight:19,color:p.muted}}>{k}</Label><Label p={p} style={{flex:1,fontSize:13.5,lineHeight:19,fontWeight:'600'}}>{v}</Label></Row>)}
       </Panel>
       {ready&&<Row style={{gap:4,alignItems:'flex-start'}}>
        <IconAction p={p} icon="heart" title={saved.includes(detail.id)?'Guardado':'Guardar'} active={saved.includes(detail.id)} onPress={()=>save(detail.id)}/>
        {nextPlanDate&&<IconAction p={p} icon="calendar" title="Planificar" onPress={()=>{setPlanSeed({offerId:detail.id,date:nextPlanDate});setPlanVisit(v=>v+1);setTab('Favoritos');setSheet(null)}}/>}
        {!!searchCore.bankMessage(detail,today)&&<IconAction p={p} icon="share" title="Compartir" onPress={()=>{const message=searchCore.bankMessage(detail,today);if(message)void shareText(message)}}/>}
        {!storageError&&!!watchCore.merchantKey(detail)&&(core.eligible(detail,today)||followed)&&<IconAction p={p} icon="bell" title={followed?'Siguiendo':'Seguir'} active={followed} onPress={()=>toggleWatch(watchCore.merchantKey(detail))}/>}
       </Row>}
       <RButton p={p} title={'Ver en '+detail.bank} primary icon="arrow" onPress={()=>{if(core.safeURL(detail.url))Linking.openURL(detail.url).catch(()=>Alert.alert('No se pudo abrir el enlace'))}}/>
       <Hint p={p}>{'Revisado el '+shortDate(detail.checked)+'. Confirma cupos y condiciones en la fuente oficial antes de pagar.'}</Hint>
       <Label p={p} style={styles.heading}>Condiciones</Label><Label p={p} lines={moreTerms?undefined:4} style={{lineHeight:21}}>{detail.terms}</Label>{detail.terms.length>190&&<RButton p={p} title={moreTerms?'Mostrar menos':'Leer todo'} onPress={()=>setMoreTerms(v=>!v)}/>}{!!detail.variant59&&hint('Variante: '+detail.variant59)}{core.eventLabels(detail).map((v,i)=><Label p={p} key={i}>{v}</Label>)}
       {core.locations(detail,dataset.locales).length>0&&<><Label p={p} style={styles.heading}>Locales informados</Label>{core.eligible(detail,today)&&<RButton p={p} title="Ver en el mapa" icon="pin" onPress={()=>goNearby(detail)}/>}{core.locations(detail,dataset.locales).slice(0,moreLocales?25:3).map((l,i)=><View key={i}><Label p={p}>{l.name}</Label>{hint(l.address)}</View>)}{!moreLocales&&core.locations(detail,dataset.locales).length>3&&<RButton p={p} title={'Ver los '+Math.min(25,core.locations(detail,dataset.locales).length)+' locales'} onPress={()=>setMoreLocales(true)}/>}{moreLocales&&core.locations(detail,dataset.locales).length>25&&hint('Consulta el listado completo en las condiciones oficiales.')}</>}
       {ready&&<View style={{gap:7}}>{!problem&&<Panel p={p} style={{gap:0,paddingVertical:3}}>
        <ListRow p={p} first icon="cart" title="Anotar esta compra" onPress={()=>goSavingsFromOffer(detail,'purchase')}/>
        <ListRow p={p} icon="close" title="No me funcionó" onPress={()=>setProblem('rechazado')}/>
        {!moreOptions?<ListRow p={p} icon="more" title="Más opciones" onPress={()=>setMoreOptions(true)}/>:<>
        {!!experience.offerContext(detail,today,'simulate')&&<ListRow p={p} icon="wallet" title="Simular ahorro" onPress={()=>goSavingsFromOffer(detail,'simulate')}/>}
        {!storageError&&(core.eligible(detail,today)||compareIds.includes(detail.id))&&<><ListRow p={p} icon="grid" title={compareIds.includes(detail.id)?'Quitar de la comparación':'Agregar a la comparación'} onPress={()=>toggleCompare(detail.id)}/>{compareIds.length>0&&<ListRow p={p} icon="right" title="Ver comparación" detail={compareIds.length+' de '+personalCore.MAX_COMPARE} onPress={goCompare}/>}</>}
        </>}
       </Panel>}
       {!!problem&&<Panel p={p} style={{gap:12,borderColor:p.gold}}>
        <Label p={p} style={{fontSize:16,fontWeight:'800'}}>¿Qué pasó en {detail.name.trim()}?</Label>
        <Segments p={p} value={problem} options={copy.PROBLEMS} onChange={setProblem}/>
        <Hint p={p}>Se abre tu correo con el aviso listo para {legal.CONTACT}. Solo incluye los datos de este descuento.</Hint>
        <RButton p={p} primary title="Enviar aviso" onPress={()=>{Linking.openURL(copy.problemMail(legal.CONTACT,detail,problem,today)).catch(()=>Alert.alert('No se pudo abrir tu correo','Escríbenos a '+legal.CONTACT))}}/>
        <Row><RButton p={p} title="Compartir" icon="share" style={{flex:1}} onPress={()=>void shareText(copy.problem(detail,problem,today))}/><RButton p={p} title="Cancelar" style={{flex:1}} onPress={()=>setProblem('')}/></Row>
       </Panel>}</View>}
      </>}
     </ScrollView>
     <Toast p={p} text={toast?.text||''} bottom={Math.max(insets.bottom,16)+8} onUndo={()=>{toast?.undo();setToast(null)}}/>
    </View>
   </View>
  </Modal>
 </View></DrawnProvider>;
}

const styles=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',gap:8},
 heading:{fontSize:18,fontWeight:'800',letterSpacing:-.6},
 title:{fontSize:27,fontWeight:'800',letterSpacing:-.9},
 circle:{width:44,height:44,borderRadius:23,borderWidth:0,alignItems:'center',justifyContent:'center'},
 search:{flex:1,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,minHeight:45,borderWidth:0,borderRadius:24},
 panel:{borderWidth:1,borderRadius:20,padding:12,gap:12},
 field:{borderWidth:1,borderRadius:13,paddingHorizontal:13,paddingVertical:12,fontSize:15},
 wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},
 button:{borderWidth:1,borderRadius:13,minHeight:44,paddingHorizontal:11,paddingVertical:10,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},
 coupon:{borderRadius:16,borderWidth:1,minHeight:81,flexDirection:'row',overflow:'hidden'},
 couponMain:{flexDirection:'row',flex:1,minWidth:0},
 stub:{width:85,alignItems:'center',justifyContent:'center',paddingHorizontal:5,paddingVertical:7},
 nav:{position:'absolute',left:9,right:9,maxWidth:600,alignSelf:'center',borderWidth:1,borderRadius:23,padding:5,flexDirection:'row',gap:2,minHeight:60,elevation:6,shadowColor:'#000',shadowOpacity:.2,shadowRadius:14,shadowOffset:{width:0,height:4}},
 navItem:{flex:1,borderRadius:17,alignItems:'center',justifyContent:'center',gap:3,paddingVertical:7,minWidth:0},
});

