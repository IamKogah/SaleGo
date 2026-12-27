'use strict';
// Une los convenios de comunas y telefonía con la revisión más reciente de sus portales oficiales.
const programs=require('./programs.json'),oldCampaigns=require('./program-campaigns.json'),oldConvenios=require('./program-convenios.json');
const review=require('./programs-2026-12-27.json');
const again=new Set(review.rechecked);
const refresh=x=>({...x,...(again.has(x.id)?{checked:review.reviewedOn}:{}),...(review.corrected[x.id]||{})});
// El directorio lleva la fecha en que se leyó su portal.
const read=new Set(['san-pedro-de-la-paz','san-bernardo','renca','penalolen','puerto-montt','talagante','claro','entel','wom','virgin-mobile']);
module.exports={programs:programs.map(p=>read.has(p.id)?{...p,checked:review.reviewedOn}:p),campaigns:[...oldCampaigns.map(refresh),...review.campaigns],convenios:[...oldConvenios.map(refresh),...review.convenios]};
