export type BackupData=Record<string,unknown>;
export const backupCore:{
 LIMIT:number;
 fileName:(day:string)=>string;
 make:(data:BackupData,day:string)=>string;
 read:(text:string)=>{ok:true;day:string;data:BackupData}|{ok:false;message:string};
 summary:(data:BackupData)=>string[];
}=require('./backup-core');
