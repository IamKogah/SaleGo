import type {Benefit} from './types';
import type {WalletCard,Program,CampaignNotice,ProgramConvenio} from './wallet-types';
export type SearchScope='all'|'bank'|'municipal'|'telefonia';
export type SearchHistory={enabled:boolean;queries:string[];views:string[]};
export type SearchMember={program:Program;item:CampaignNotice|ProgramConvenio;saved:boolean;key:string};
export type SearchResults={bank:Benefit[];municipal:SearchMember[];telefonia:SearchMember[];programs:{program:Program;saved:boolean}[];conditional:CampaignNotice[]};
export type SearchInput={rows:Benefit[];programs:Program[];campaigns:CampaignNotice[];convenios:ProgramConvenio[];banks:string[];cards:WalletCard[];selected:string[];today:string;query:string;mine?:boolean};
export const searchCore:{
 searchCatalog:(input:SearchInput)=>SearchResults;
 cleanHistory:(value:unknown,rows:Benefit[])=>SearchHistory;
 setHistory:(history:SearchHistory,enabled:boolean)=>SearchHistory;
 rememberQuery:(history:SearchHistory,query:string)=>SearchHistory;
 rememberView:(history:SearchHistory,offer:Benefit,today:string)=>SearchHistory;
 recentViews:(history:SearchHistory,rows:Benefit[],today:string)=>Benefit[];
 bankMessage:(offer:Benefit,today:string)=>string|null;
 memberMessage:(item:CampaignNotice|ProgramConvenio,program:Program|undefined,today:string)=>string|null;
}=require('./search-core');
