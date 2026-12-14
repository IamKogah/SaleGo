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
 const api=Object.freeze({snapshot});root.SaleGoHealth68=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
