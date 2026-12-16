// Private evidence model. A coupon use deadline never creates a purchase window.
function rewards(records){
 const rows=[];
 for(const r of records){
  const match=r.restrictions.match(/(?:Vencimiento de uso de cupón ya canjeado: |Uso del cupón hasta )(\d\d)\/(\d\d)\/(\d{4})/);
  if(!match)continue;
  const cost=r.discount.match(/([\d.]+) (Fpuntos|ScotiaPesos)/);
  if(!cost)throw Error('Unidad no identificada en '+r.merchant);
  rows.push({...r,reward_kind:'points',unit:cost[2],points:Number(cost[1].replaceAll('.','')),
   windows:{issue:null,redemption:null,use:{start:null,end:[match[3],match[2],match[1]].join('-')}}});
 }
 for(const [merchant,reward_kind] of [['Red Movilidad — Dale QR (tarifa mensual)','conditional'],
  ['Spotify y Uber One — cashback Premium MACHBANK','cashback']]){
  const r=records.find(o=>o.merchant===merchant);
  if(!r)throw Error('Revisar '+merchant);
  rows.push({...r,reward_kind,windows:reward_kind==='conditional'?{}:{purchase:{start:r.start,end:r.end},cashback:null}});
 }
 return rows;
}
function report(records){
 const rows=rewards(records);
 const source=o=>'['+o.merchant+']('+o.sources[0].url+')';
 return ['## Sprint 07 · Compras y recompensas','',
 'El Sprint 07 incorporó Barros Negros, Bohmoz & Co, Sushi & Burger Home Viña y Animal Cocktail Lab. Tololo Beach pasó a cuarentena en el Sprint 11. En Animal se admite billetera solo con crédito y tarjeta física con crédito o débito. Se mantienen las exclusiones especiales. Copec con MACHBANK exige crédito virtual en la app y se mide por litro. Papa Johns con Tenpo exige cupón y mínimo de $15.000, sin tope confirmado. Estas dos últimas compras quedan fuera del cálculo automático y terminan en diciembre.','',
 'Sin días de compra confirmados quedan Navidad Iluminada (evento), La Jauría (servicio de adiestramiento), Clínica Costa Verde (reserva sin detalle de tratamientos) y WeTransport. Despegar tiene condiciones contradictorias. Examedi, Vira Vira y Salcobrand requieren aclarar acceso, estadía o cobertura. Ver las [fuentes por ficha](RESEARCH.json).','',
 'La obtención del código y el período de canje siguen sin confirmar. El fin de uso se refiere al cupón ya obtenido. No se estima un valor en pesos ni se generan alertas de compra.','',
 '| Fuente | Requisito y recompensa | Último uso |','|---|---|---|',
 ...rows.filter(o=>o.reward_kind==='points').map(o=>'| '+source(o)+' | '+o.discount+' | '+o.windows.use.end+' |'),'',
 source(rows.find(o=>o.reward_kind==='conditional'))+' es un programa mensual. Umbral de $42.000 por persona y aplicación, sin sumar meses ni aplicaciones. Se debe validar cada viaje por QR. Sin fin confirmado, se excluye del calendario.','',
 source(rows.find(o=>o.reward_kind==='cashback'))+' requiere Premium y suscripciones mensuales. El abono posterior depende de la contabilización. Sin alta ni activación del plan.',''];
}
module.exports={rewards,report};
