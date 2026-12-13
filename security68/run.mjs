import {readFileSync,writeFileSync,rmSync,mkdtempSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
if(!process.env.SALEGO_RULES)throw Error('Exporta las reglas reales y configura SALEGO_RULES');
const rules=readFileSync(resolve(process.env.SALEGO_RULES),'utf8');if(!rules.trim())throw Error('Reglas vacías');
if(!rules.includes("request.auth.uid == 'sender-fixture'"))throw Error('Solo se admite copia de reglas con identidad sintética del emisor');
const dir=mkdtempSync('.runtime68-'),f=dir+'/firebase.json',r=dir+'/firestore.rules';
try {
 writeFileSync(r,rules,{flag:'wx'});writeFileSync(f,JSON.stringify({firestore:{rules:'firestore.rules'},emulators:{firestore:{host:'127.0.0.1',port:18080},auth:{host:'127.0.0.1',port:19099},ui:{enabled:false},singleProjectMode:true}}),{flag:'wx'});
 const env={...process.env,CI:'true',SALEGO_RULES_TEST:resolve(r)};for(const key of ['FIREBASE_TOKEN','GOOGLE_APPLICATION_CREDENTIALS','GOOGLE_CLOUD_PROJECT','GCLOUD_PROJECT','FIREBASE_CONFIG','FIRESTORE_EMULATOR_HOST','FIREBASE_AUTH_EMULATOR_HOST'])delete env[key];
 const p=spawnSync(process.execPath,['node_modules/firebase-tools/lib/bin/firebase.js','emulators:exec','--project','demo-salego-68','--config',f,'--only','firestore,auth','node --test firebase.test.mjs'],{env,stdio:'inherit'});if(p.error)throw p.error;process.exitCode=p.status??1;
} finally {rmSync(dir,{force:true,recursive:true});}
