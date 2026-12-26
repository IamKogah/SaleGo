import type {Entry,Income} from './screens-types';
export type Movement={date:string;name:string;category:string;amount:number;kind:'income'|'expense'};
export type ReadResult={items:Movement[];skipped:number;mercadoPago?:{verified:boolean;credit:number;debit:number}};
export type ReviewRow=Movement&{key:string;include:boolean;duplicate:boolean;reason:string};
export type Batch={id:string;count:number;income:number;expense:number;from:string;to:string};
export type Word={x:number;y:number;width:number;s:string};
export type PdfError='PASSWORD'|'WRONG_PASSWORD'|'PAGES'|'READ'|'TIMEOUT';
export type PdfJob={data:string;password:string};
export type PickedFile={name:string;size:number;bytes:()=>Promise<Uint8Array>;base64:()=>Promise<string>;discard:()=>void};
export const statementCore:{
 MAX_BYTES:number;PDF_ERRORS:Record<PdfError,string>;kind:(name:string)=>'pdf'|'xlsx'|'csv'|null;
 readTable:(type:'csv'|'xlsx',bytes:Uint8Array,today:string)=>Promise<ReadResult>;readPages:(pages:Word[][],today:string)=>ReadResult;
 review:(result:ReadResult,entries:Entry[],incomes:Income[],pdf:boolean)=>ReviewRow[];
 totals:(rows:ReviewRow[])=>{count:number;income:number;expense:number};
 records:(rows:ReviewRow[],batchId:string,id:()=>string)=>{entries:Entry[];incomes:Income[]};
 batches:(entries:Entry[],incomes:Income[])=>Batch[];without:<T extends {batchId?:string}>(rows:T[],batchId:string)=>T[];
}=require('./statement-core');
