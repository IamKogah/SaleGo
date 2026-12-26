import type {Benefit,Location} from './types';
import type {WalletCard} from './wallet-types';
export type Region={latitude:number;longitude:number;latitudeDelta:number;longitudeDelta:number};
export type Position={lat:number;lon:number};
export type NearRow={l:Location;o:Benefit};
export type Place={key:string;name:string;address:string;commune?:string;lat:number|null;lon:number|null;km:number|null;offers:Benefit[]};
export type Cluster={key:string;places:Place[];lat:number;lon:number};
export type NearFilter={query:string;region:string;commune:string;offerId:string;mine:boolean;onlyToday:boolean;radius:number;banks:string[];cards:WalletCard[]};
export type MapProps={clusters:Cluster[];target:Region;targetKey:number;position:Position|null;selected:string;accent:string;onAccent:string;dark:boolean;onRegion:(r:Region)=>void;onSelect:(c:Cluster)=>void};
export const nearbyCore:{
 available:(offers:Benefit[],locales:Location[],today:string)=>NearRow[];
 places:(rows:NearRow[],f:NearFilter,today:string,position:Position|null)=>Place[];
 clusters:(items:Place[],region:Region,max?:number)=>Cluster[];
 fit:(points:{lat:number|null;lon:number|null}[],min?:number)=>Region|null;
 start:(items:Place[],position:Position|null,filtered:boolean)=>Region;
 distanceLabel:(km:number|null)=>string;names:(rows:NearRow[],key:'region'|'commune')=>string[];SANTIAGO:Region;
}=require('./nearby-core');
