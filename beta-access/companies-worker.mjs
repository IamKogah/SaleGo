import {testNotification} from './memberships.mjs';
import * as companyPanel from './company-admin.mjs';
import beta from './integration.mjs';
import {mobile} from './mobile-api.mjs';

// Dedicated beta. No scheduled billing or production credentials.
export const companyName='salego-empresas-beta';
export const companyOrigin='https://'+companyName+'.matiasmonza-m21.workers.dev';
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.origin!==companyOrigin||env.BETA_ORIGIN!==companyOrigin||!env.SALEGO_DB||!env.ASSETS)
   return new Response('No disponible',{status:403,headers:{'Cache-Control':'no-store'}});
  if(url.pathname==='/webhooks/mp-test')return testNotification(request,env);
  if(url.pathname.startsWith('/mobile/v1/'))return mobile(request,{SALEGO_DB:env.SALEGO_DB,BETA_SESSION_KEY:env.BETA_SESSION_KEY});
  const response=await beta.fetch(request,{
   ASSETS:env.ASSETS,SALEGO_DB:env.SALEGO_DB,BETA_ORIGIN:companyOrigin,
   BETA_SESSION_KEY:env.BETA_SESSION_KEY,BETA_ALLOWED_GITHUB_IDS:env.BETA_ALLOWED_GITHUB_IDS,
   GOOGLE_CLIENT_ID:env.GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET:env.GOOGLE_CLIENT_SECRET,
   MP_TEST_SELLER_TOKEN:env.MP_TEST_SELLER_TOKEN,MP_TEST_BUYER_EMAIL:env.MP_TEST_BUYER_EMAIL,
   GITHUB_CLIENT_ID:env.GITHUB_CLIENT_ID,GITHUB_CLIENT_SECRET:env.GITHUB_CLIENT_SECRET,
   SALEGO_REVIEWER_ID:env.SALEGO_REVIEWER_ID,MP_SUBSCRIPTIONS:'disabled',PRIVATE_COMPANIES:true,webApp:env.WEB_APP==='enabled',companyPanel,companyAdminId:'367581084'
  });
  if(['/_beta/callback','/_beta/google/callback'].includes(url.pathname)&&response.headers.get('location')==='/')
   response.headers.set('location','/?empresas');
  const denied=[401,403].includes(response.status);
  if(denied&&request.method==='GET'&&['/admin','/_beta/callback','/_beta/google/callback','/registro'].includes(url.pathname)){
   const callback=url.pathname.startsWith('/_beta/');
   const payment=url.pathname==='/admin'&&url.searchParams.get('prueba')==='retorno';
   const title=payment?'Regresa al panel original':response.status===401?
    (callback?'El inicio de sesión no se completó':'No hay una sesión activa'):
    (callback?'La cuenta no pudo acceder':'Esta cuenta no tiene permisos de administración');
   const detail=payment?'Vuelve a la ventana de SaleGo Admin y pulsa Consultar pago. Esta pantalla no confirma el cobro.':
    callback?'Inicia el acceso de nuevo en la misma ventana y selecciona la cuenta correcta.':
    'Para abrir Administración usa la cuenta autorizada de GitHub. Google abre un perfil independiente.';
   const headers=new Headers(response.headers);
   headers.set('Content-Type','text/html; charset=utf-8');
   headers.delete('Content-Length');
   return new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Acceso · SaleGo</title><style>body{background:#171512;color:#fff6ea;font:16px/1.5 system-ui;margin:12vh auto;padding:22px;max-width:450px}a,b{color:#ffda7d}a{display:block;margin:22px 0}a:first-of-type{padding:14px;border-radius:14px;text-align:center;background:#ffda7d;color:#221a12;font-weight:bold;text-decoration:none}</style>
    <b>SaleGo · Empresas</b><h1>${title}</h1><p>${detail}</p><a href="/admin/entrar">Entrar al panel con GitHub</a><a href="/">Volver a SaleGo</a></html>`,{status:response.status,headers});
  }
  return response;
 }
};
