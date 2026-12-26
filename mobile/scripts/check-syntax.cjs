'use strict';
// TypeScript is already a development dependency of Expo. Parse every local
// source file, including JSX branches that Node-only logic tests cannot load.
const fs=require('node:fs');
const path=require('node:path');
let ts;
try { ts=require('typescript'); }
catch { console.error('No se encontró TypeScript en node_modules. Ejecuta la instalación habitual del proyecto antes de comprobar la sintaxis.'); process.exit(2); }
const root=path.resolve(__dirname,'..');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):e.isFile()&&/\.tsx?$/.test(e.name)&&!e.name.endsWith('.d.ts')?[path.join(dir,e.name)]:[]);
const files=[...walk(path.join(root,'src')),path.join(root,'App.tsx'),path.join(root,'index.ts')];
const errors=[];
for(const file of files){
 const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{
  fileName:file,reportDiagnostics:true,
  compilerOptions:{target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.Preserve,isolatedModules:true}
 });
 for(const d of result.diagnostics||[]){
  if(d.category!==ts.DiagnosticCategory.Error)continue;
  const pos=d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start):null;
  errors.push(path.relative(root,file)+(pos?':'+(pos.line+1)+':'+(pos.character+1):'')+' — '+ts.flattenDiagnosticMessageText(d.messageText,' '));
 }
}
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Sintaxis TypeScript/JSX correcta: '+files.length+' archivos.');
