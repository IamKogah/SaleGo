// Solo si la persona elige «Recordar sesión»: guarda en este navegador la credencial de renovación,
// nunca la contraseña ni el correo. La web no carga código de terceros que pueda leerla.
import {openAccounts} from './build-mode';
import type {SecureSessionStorage} from './auth-session-types';
export const secureSessionStorage:SecureSessionStorage|null=openAccounts?{
 available:async()=>{try{const k='salego.prueba';localStorage.setItem(k,'1');localStorage.removeItem(k);return true}catch{return false}},
 read:async slot=>localStorage.getItem(slot),
 write:async(slot,value)=>localStorage.setItem(slot,value),
 remove:async slot=>localStorage.removeItem(slot)
}:null;
