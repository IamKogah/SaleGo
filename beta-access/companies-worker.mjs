import * as companyPanel from './company-admin.mjs';
import beta from './integration.mjs';

// Dedicated beta. No scheduled billing or production credentials.
export const companyName='salego-empresas-beta';
export const companyOrigin='https://'+companyName+'.matiasmonza-m21.workers.dev';
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.origin!==companyOrigin||env.BETA_ORIGIN!==companyOrigin||!env.SALEGO_DB||!env.ASSETS)
   return new Response('No disponible',{status:403,headers:{'Cache-Control':'no-store'}});
  const response=await beta.fetch(request,{
   ASSETS:env.ASSETS,SALEGO_DB:env.SALEGO_DB,BETA_ORIGIN:companyOrigin,
   BETA_SESSION_KEY:env.BETA_SESSION_KEY,BETA_ALLOWED_GITHUB_IDS:env.BETA_ALLOWED_GITHUB_IDS,
   GOOGLE_CLIENT_ID:env.GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET:env.GOOGLE_CLIENT_SECRET,
   MP_TEST_SELLER_TOKEN:env.MP_TEST_SELLER_TOKEN,MP_TEST_BUYER_EMAIL:env.MP_TEST_BUYER_EMAIL,
   GITHUB_CLIENT_ID:env.GITHUB_CLIENT_ID,GITHUB_CLIENT_SECRET:env.GITHUB_CLIENT_SECRET,
   SALEGO_REVIEWER_ID:env.SALEGO_REVIEWER_ID,MP_SUBSCRIPTIONS:'disabled',PRIVATE_COMPANIES:true,companyPanel,companyAdminId:'367581084'
  });
  if(['/_beta/callback','/_beta/google/callback'].includes(url.pathname)&&response.headers.get('location')==='/')
   response.headers.set('location','/?empresas');
  return response;
 }
};
