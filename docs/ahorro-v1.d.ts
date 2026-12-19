// Local dates use America/Santiago. All money values are integer CLP.
export type Rubro = 'Súper'|'Gastronomía'|'Farmacias'|'Combustible'|'Transporte'|
  'Delivery'|'Salud'|'Panoramas'|'Hogar'|'Compras'|'Viajes'|'Otros';
type Mes = `${number}-${number}`;
type Dia = `${Mes}-${number}`;
type Registro<T> = {id:string; createdAt:string; updatedAt:string} &
  (T & {deletedAt?:never} | {deletedAt:string});
export interface AhorroLocalV1 {
 version: 1;
 incomes?: Registro<{date:Dia; name:string; amount:number; source?:"statement"; batchId?:string}>[];
 entries: Registro<{
  date:Dia; category:Rubro; name:string; paid:number; amount:number;
  estimate:number|null; offerId:string|null; batchId?:string; source:'statement'|'manual'|'offer'|'simulation';
 }>[];
 budgets: Registro<{month:Mes; category:Rubro; limit:number}>[];
 plans: Registro<{date:Dia; name:string; offerIds:string[]}>[];
 reports: Registro<{
  offerId:string; name:string; bank:string; checked?:Dia; url:string;
  reason:'Vigencia'|'Tope'|'Condiciones'; note:string;
 }>[];
}
