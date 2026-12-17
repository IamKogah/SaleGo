/* SaleGo 6.8: only fixed labels, no identifiers, no I/O. */
(function (root) {
 'use strict';
 function snapshot(s={}) {
  const unknown='Sin verificar', no='No aplica', check='Requiere revisión';
  return [
   ['Conectividad',s.online===false?'Sin conexión':s.online===true?'Red disponible (señal local)':unknown],
   ['Autenticación',s.authStatus==='error'?check:s.authStatus==='ready'?(s.signed?'Sesión activa':'Invitado'):unknown],
   ['Cloud Sync',!s.signed||!s.syncEnabled?no:s.syncConflict?'Conflicto pendiente':s.online===false?'Cambios locales':s.syncBusy?'En curso':s.syncLast?'Confirmación histórica; estado actual sin verificar':unknown],
   ['Smart Push',!s.signed?no:!s.pushSupported?'No compatible':!s.pushConfigured?unknown:s.pushActive?(s.pushPermission==='granted'?'Registro local; entrega sin verificar':check):'Desactivado localmente'],
   ['Smart Admin',!s.signed?no:s.adminAllowed?'Autorización consultada anteriormente; vigencia sin verificar':unknown],
   ['SaleGo Plus',!s.signed?no:s.planChecked?'Plan consultado anteriormente; vigencia sin verificar':unknown],
   ['Smart Collector Precision',s.collectorMode==='live'?'Catálogo recibido; precisión sin verificar':s.collectorMode==='cached'?'Copia local o parcial; vigencia sin verificar':s.collectorMode==='manual'?'Importado localmente; vigencia sin verificar':s.collectorMode==='preview'?'Vista de referencia; vigencia sin verificar':s.collectorMode==='error'?check:unknown],
   ['Almacenamiento local',s.local==='ok'?'Lectura validada; escritura sin comprobar':s.local==='degraded'?check:unknown],
   ['Cambios personales',!s.signed||!s.syncEnabled?no:s.syncConflict?'Conflicto pendiente':s.syncPending==='pending'?'Cambios locales pendientes':s.syncPending==='clean'?'Sin diferencias locales con última base; nube sin verificar':unknown],
   ['Fecha de revisión del catálogo',s.collectorMode==='manual'||s.collectorMode==='preview'?no:s.catalogAge==='old'?'Fecha más reciente superior a 7 días; revisar':s.catalogAge==='future'?'Fecha futura; revisar reloj o catálogo':s.catalogAge==='recent'?'Fecha más reciente dentro de 7 días; vigencia sin verificar':unknown],
   ['Service Worker',s.worker==='unsupported'?'No compatible':s.worker==='controlled'?'Controla esta página; versión sin verificar':s.worker==='uncontrolled'?'Sin control de esta página; revisa la instalación':unknown]
  ];
 }
 // Private beta: these descriptions deliberately do not infer Firebase access
 // from the separate GitHub OAuth gate.
 function betaSnapshot(s={}) {
  const entries=new Map(snapshot(s));
  entries.set('Autenticación',!s.betaProfileValid?'Perfil de beta sin verificar':s.betaSession==='confirmed'?'Sesión GitHub confirmada en esta consulta; no implica permisos Firebase':s.betaSession==='rejected'?'Sesión rechazada o perfil cambiado; vuelve a entrar':s.betaSession==='unavailable'?'No se pudo comprobar la sesión actual':'Acceso GitHub validado al cargar; sesión actual sin comprobar');
  entries.set('Cloud Sync','Desactivado en beta; requiere Firebase aislado');
  entries.set('Smart Push','Desactivado en beta; requiere entorno aislado y pruebas de entrega');
  entries.set('Smart Admin','Desactivado en beta; permisos de servidor pendientes');
  entries.set('SaleGo Plus','Piloto sin cobros; acceso premium sin verificar');
  entries.set('Cambios personales','Preferencias locales por perfil; sin sincronización');
  entries.set('Service Worker','Desactivado intencionalmente en beta privada');
  if(s.local==='ok'&&s.localWrite==='ok')entries.set('Almacenamiento local','Lectura y escritura de ensayo comprobadas; no valida todos los datos');
  if(s.localWrite==='degraded')entries.set('Almacenamiento local','Escritura de ensayo fallida; requiere revisión');
  return [...entries];
 }
 function probeStorage(storage,key) {
  // Call only on explicit refresh; no personal values, no network, no overwrite.
  if(typeof key!=='string'||!key.startsWith('salego-health-probe-'))return 'degraded';
  let inserted=false;
  try {
   if(storage.getItem(key)!==null)return 'degraded';
   storage.setItem(key,'1');inserted=true;
   if(storage.getItem(key)!=='1')return 'degraded';
   storage.removeItem(key);inserted=false;
   return storage.getItem(key)===null?'ok':'degraded';
  }catch{return 'degraded'}
  finally{if(inserted)try{storage.removeItem(key)}catch{}}
 }
 const api=Object.freeze({snapshot,betaSnapshot,probeStorage});root.SaleGoHealth68=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
