"""Evidence-only extraction and conservative, separately reviewed Legend records."""
import re, datetime as dt, json, hashlib
from pathlib import Path
import multibanco as multi
MONEY=r'\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?![\d.,])'
MONTHS='|'.join(multi.MONTHS)

def precision(text):
 t=multi.fold(' '.join(text.split())); caps=[]; excluded=set(); unresolved=False
 pattern=r'\b(?:maximo\s+(?:de\s+)?descuento|descuento\s+maximo|tope(?:\s+de\s+descuento)?)(?:[^$.;]{0,170})'+MONEY
 for m in re.finditer(pattern,t):
  c=m[0]; tail=t[m.end():m.end()+65].split('.')[0]; ctx=c+tail
  scope='monthly' if re.search(r'\b(?:mensual|por mes)\b',ctx) else 'purchase' if 'por compra' in ctx or 'por transaccion' in ctx else 'unknown'
  caps.append({'clp':int(m[1].replace('.','')),'scope':scope,'holder':bool(re.search(r'por (?:cliente|titular|rut)',ctx)),'context':ctx})
 for m in re.finditer(r'\b(?:no (?:disponible|aplica|valido|rige)|excepto|se excluye)\s+(?:el\s+|los\s+|dia\s+)*([^.;]{1,120})',t):
  phrase=m[1]; found=False
  for d in re.finditer(r'\b(\d{1,2})\s+de\s+('+MONTHS+r')\s+de\s+(20\d{2})\b',phrase):
   try:excluded.add(dt.date(int(d[3]),multi.MONTHS.index(d[2])+1,int(d[1])).isoformat());found=True
   except ValueError:unresolved=True
  for d in re.finditer(r'\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b',phrase):
   try:excluded.add(dt.date(int(d[3]),int(d[2]),int(d[1])).isoformat());found=True
   except ValueError:unresolved=True
  if not found and (re.search(r'\b(?:fechas?|feriados?|lunes|martes|miercoles|jueves|viernes|sabado|domingo|'+MONTHS+r')\b',phrase) or re.search(r'\d',phrase)):unresolved=True
 benefit=t.split('restricciones')[0]; restrictions=t.split('restricciones',1)[1] if 'restricciones' in t else ''
 card_names={'legend':r'\blegend\b','black':r'\bblack\b','signature':r'\bsignature\b','gold':r'\bgold\b','platinum':r'\bplatinum\b','business':r'\bbusiness\b','rappi':r'\brappi\b','condell':r'\bcondell\b'}
 def cards(s):return sorted(k for k,v in card_names.items() if re.search(v,s))
 benefit_line=re.search(r'\bbeneficio\s+\d+%[^.]{0,220}',benefit)
 restrictions_allowed=re.split(r'\bexcluye\b',restrictions,1)[0][:450]
 excluded_cards=re.search(r'excluye tarjetas?[^)]{0,300}',restrictions)
 return {'caps':caps,'excluded_dates':sorted(excluded),'unresolved_date_exclusions':unresolved,'benefit_cards':cards(benefit_line[0] if benefit_line else ''),'restriction_cards':cards(restrictions_allowed),'excluded_cards':cards(excluded_cards[0] if excluded_cards else ''),'soft_error':bool(re.search(r'pagina no encontrada|page not found|error 404|no pudimos encontrar|pagina que buscas no existe|no encontramos la pagina',t))}

def reviewed_record(row):
 """Only the explicitly reviewed six URLs; no other candidate auto-approved."""
 r=row.get('record'); text=row.get('excerpt',''); p=precision(text); t=multi.fold(text)
 if not r or row.get('truncated') or p['soft_error'] or p['unresolved_date_exclusions']:raise ValueError('Evidencia incompleta')
 if r['bank']!='Itaú' or r['discount']!='40%' or r['days']!=[4] or p['excluded_dates']!=['2026-12-31']:raise ValueError('Condiciones distintas')
 if 'legend' not in p['benefit_cards'] or 'legend' not in p['restriction_cards'] or 'legend' in p['excluded_cards']:raise ValueError('Elegibilidad no confirmada')
 if not p['caps'] or {(c['clp'],c['scope'],c['holder']) for c in p['caps']}!={(100000,'monthly',True)}:raise ValueError('Tope no confirmado')
 if not all(x in t for x in ('consumo en el local','excluye propinas','no acumulable','sin giro comercial','mencionar')):raise ValueError('Restricciones incompletas')
 o={k:v for k,v in r.items() if k not in ('row_hash','source_hash')};o.update(card='Crédito Legend Itaú',terms='Consumo presencial; avisa antes de pagar con crédito Legend Itaú o billetera digital de esa tarjeta. Titular persona natural sin giro comercial; tarjeta emitida en Chile. Excluye propinas y acumulación con otras promociones. Tope mensual $100.000 por cliente titular; confirma saldo disponible y si se comparte con otros beneficios. No aplica el 31/12/2026. Confirma sucursal y condiciones en la fuente oficial.',excluded_dates=p['excluded_dates'],cap_clp=100000,cap_period='monthly',cap_scope='holder',card_products=['Legend'],reviewed_precision=True,checked=row['checked'])
 return o

def references():return json.loads(Path(__file__).with_name('referencia46.json').read_text())
