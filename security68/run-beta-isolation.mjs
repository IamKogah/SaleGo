import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
const dir=mkdtempSync('.runtime-beta-');
try {
 const rules=readFileSync(new URL('../firebase-beta/firestore.candidate.rules',import.meta.url),'utf8');
 writeFileSync(dir+'/firestore.rules',rules,{flag:'wx'});
 writeFileSync(dir+'/firebase.json',JSON.stringify({firestore:{rules:'firestore.rules'},emulators:{auth:{host:'127.0.0.1',port:19099},firestore:{host:'127.0.0.1',port:18081},ui:{enabled:false},singleProjectMode:true}}),{flag:'wx'});
 const env={...process.env,CI:'true'};
 for(const key of ['FIREBASE_TOKEN','GOOGLE_APPLICATION_CREDENTIALS','GOOGLE_CLOUD_PROJECT','GCLOUD_PROJECT','FIREBASE_CONFIG','FIRESTORE_EMULATOR_HOST','FIREBASE_AUTH_EMULATOR_HOST'])delete env[key];
 const p=spawnSync(process.execPath,['node_modules/firebase-tools/lib/bin/firebase.js','emulators:exec','--project','demo-salego-beta-isolated','--config',resolve(dir+'/firebase.json'),'--only','auth,firestore','node --test beta-isolation.test.mjs'],{env,stdio:'inherit'});
 if(p.error)throw p.error;process.exitCode=p.status??1;
} finally{rmSync(dir,{force:true,recursive:true})}
