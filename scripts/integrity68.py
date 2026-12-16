"""Fail-closed publication gate for catalog structure; review-only commercial signals."""
import argparse
from collections import Counter, defaultdict
from temu695 import variants
import datetime as dt
from decimal import Decimal
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

FILES=('ofertas.json','itau_expansion.json','tenpo_59.json')
REQUIRED=('id','name','bank','category','discount','card','terms','url')
MONEY=('cap_clp','minimum_clp','price59','reward_cap59')
TRACK={'utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','fbclid'}

def strict_object(pairs):
 result={}
 for k,v in pairs:
  if k in result:raise ValueError('clave JSON repetida')
  result[k]=v
 return result

def reject_constant(_):raise ValueError('constante JSON no válida')

def read(path):
 return json.loads(path.read_text(encoding='utf-8'),object_pairs_hook=strict_object,parse_constant=reject_constant)

def date(value):
 if not isinstance(value,str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',value):raise ValueError('fecha inválida')
 return dt.date.fromisoformat(value)

def norm(value):
 return ' '.join(''.join(c for c in unicodedata.normalize('NFKD',value.casefold()) if not unicodedata.combining(c)).split())

def urlkey(value):
 if any(ord(c)<33 or c=='\\' for c in value):raise ValueError('URL inválida')
 p=urlsplit(value)
 if p.scheme!='https' or not p.hostname or p.username is not None or p.password is not None or p.port not in (None,443):raise ValueError('URL inválida')
 q=urlencode(sorted((k,v) for k,v in parse_qsl(p.query,keep_blank_values=True) if k.lower() not in TRACK))
 return urlunsplit(('https',p.hostname.lower(),p.path.rstrip('/') or '/',q,''))

def inspect(catalogs,today):
 errors=Counter(); warnings=Counter();ids=Counter();urls=defaultdict(list);signatures=Counter();counts={}
 for name in FILES:
  rows=catalogs.get(name)
  if not isinstance(rows,list) or (name==FILES[0] and not rows):
   errors['catálogo ausente, vacío o inválido']+=1;continue
  counts[name]=len(rows)
  for o in rows:
   if not isinstance(o,dict) or any(not isinstance(o.get(k),str) or not o[k].strip() for k in REQUIRED):
    errors['campos obligatorios inválidos']+=1;continue
   ids[o['id']]+=1
   try:
    u=urlkey(o['url']);urls[(norm(o['bank']),u)].append(o)
   except ValueError:errors['URL inválida']+=1
   try:
    start,end,checked=(date(o.get(k)) for k in ('start','end','checked'))
    if start>end:errors['vigencia invertida']+=1
    if end<today:warnings['promoción vencida']+=1
    if checked>today:warnings['fecha de revisión futura']+=1
    for k in ('dates','excluded_dates'):
     if k not in o:continue
     values=o[k]
     if not isinstance(values,list):errors['lista de fechas inválida']+=1;continue
     try:
      stamps=[date(v) for v in values]
      if any(not start<=v<=end for v in stamps):warnings['fecha específica fuera de vigencia']+=1
      if len(set(stamps))!=len(stamps):warnings['fecha específica repetida']+=1
     except ValueError:errors['lista de fechas inválida']+=1
   except ValueError:errors['fecha inválida']+=1
   for key,allowed in [('days',None),('channels',{'online','presencial'})]:
    if key not in o:continue
    values=o[key]
    good=isinstance(values,list) and all((type(v) is int and 0<=v<=6) if allowed is None else (isinstance(v,str) and v in allowed) for v in values)
    if not good:errors['días o canales inválidos']+=1
    elif len(set(values))!=len(values):warnings['días o canales repetidos']+=1
   for k in MONEY:
    if k in o and o[k] is not None and (type(o[k]) is not int or o[k]<0):errors['importe inválido']+=1
   discount=o['discount'].strip()
   if re.fullmatch(r'[+-]?\d+(?:[.,]\d+)?%',discount):
    value=Decimal(discount[:-1].replace(',','.'))
    if not 0<=value<=100:errors['porcentaje fijo fuera de rango']+=1
   signatures[tuple(norm(o[k]) for k in ('bank','name','card','discount'))+(str(o.get('start')),str(o.get('end')))]+=1
 errors['ID repetido entre catálogos']=sum(n-1 for n in ids.values() if n>1)
 warnings['URL compartida por variantes']=sum(1 for group in urls.values() if len(group)>1 and not (len(group)==2 and variants(*group)))
 warnings['posibles duplicados comerciales']=sum(1 for n in signatures.values() if n>1)
 return {'counts':counts,'total':sum(counts.values()),'errors':{k:v for k,v in errors.items() if v},'warnings':{k:v for k,v in warnings.items() if v}}

def main():
 p=argparse.ArgumentParser();p.add_argument('--site',type=Path,default=Path(__file__).resolve().parents[1]/'site');p.add_argument('--today');a=p.parse_args()
 from zoneinfo import ZoneInfo
 today=date(a.today) if a.today else dt.datetime.now(ZoneInfo('America/Santiago')).date()
 try:result=inspect({name:read(a.site/name) for name in FILES},today)
 except (OSError,ValueError,UnicodeError,RecursionError):
  print('Smart Data Integrity: lectura JSON inválida o incompleta');return 1
 print(json.dumps(result,ensure_ascii=False,sort_keys=True))
 if result['errors']:print('Smart Data Integrity: publicación bloqueada');return 1
 print('Smart Data Integrity: estructura aprobada; advertencias requieren revisión humana');return 0

if __name__=='__main__':raise SystemExit(main())
