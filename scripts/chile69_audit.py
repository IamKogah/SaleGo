"""Auditoría de evidencia Banco de Chile, sin publicación ni aprobación."""
import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
from urllib.parse import urlsplit
from precision673 import Fetcher, ROOT, chile_detail_links, hints, safe, urlkey, day_now

BASE='https://sitiospublicos.bancochile.cl/personas/beneficios/'
BANK='Banco de Chile'
LISTINGS=(
 BASE+'sabores?maincat=beneficios%2Fsabores&subcat=beneficios%2Fsabores%2Frestaurantes-y-bares',
 BASE+'todos-los-beneficios',
 BASE+'campanas/big5-dto',
 BASE+'panoramas',
 BASE+'campanas/forus-travel-infinite',
 BASE+'campanas/forus-travel-black',
)

def detail(url):
 if not isinstance(url,str):return None
 try:
  links=chile_detail_links(BASE+'todos-los-beneficios',[url],1)
  return links[0] if links else None
 except (ValueError,TypeError):return None

def run(fetch,pending,reviewed,limit=12,offset=0):
 limit=max(0,min(24,limit))
 known={detail(r.get('url')) for r in reviewed}
 queued={detail(r.get('url')):r.get('name','') for r in pending if detail(r.get('url'))}
 queue=[u for u in queued if u not in known]
 offset=max(0,offset)%len(queue) if queue else 0
 queue=queue[offset:]+queue[:offset]
 discovered={}
 rows=[]
 for u in LISTINGS[:limit]:
  row={'url':u,'kind':'listing','decision':'NO PUBLICAR'}
  try:
   final,body,links,structured,meta=fetch(BANK,u)
   if not safe(BANK,final):raise ValueError('redirección fuera de dominio')
   new=chile_detail_links(final,links)
   row.update(status='ok' if body.strip() else 'sin contenido',links=len(new))
   for v in new:
    if v not in known and v not in queued and len(discovered)<100:discovered.setdefault(v,u)
  except Exception as e:row.update(status='no consultado',error=type(e).__name__,http=getattr(e,'code',None))
  rows.append(row)
 # Alternate existing pending and newly discovered URLs to avoid starving either queue.
 new=list(discovered)
 ordered=[]
 for i in range(max(len(queue),len(new))):
  if i<len(queue):ordered.append(queue[i])
  if i<len(new):ordered.append(new[i])
 for u in ordered[:max(0,limit-len(rows))]:
  row={'url':u,'kind':'detail','name':queued.get(u,''),'decision':'NO PUBLICAR'}
  try:
   final,body,links,structured,meta=fetch(BANK,u)
   if not safe(BANK,final) or detail(final)!=u:raise ValueError('ficha cambió de URL')
   ev=hints(BANK,body,[])
   row.update(status='requiere revisión' if body.strip() else 'sin contenido',
              sha256=hashlib.sha256(body.encode()).hexdigest(),
              date_hints=ev['date_hints'],percent_hints=ev['percent_hints'],flags=ev['flags'])
  except Exception as e:row.update(status='no consultado',error=type(e).__name__,http=getattr(e,'code',None))
  rows.append(row)
 return {'date':day_now().isoformat(),'approved':0,'published':0,
         'attempted':len(rows),'pending_input':len(queue),'offset':offset,
         'discovered':[{'url':u,'source':v,'decision':'NO PUBLICAR'} for u,v in discovered.items()],
         'records':rows}

def main():
 p=argparse.ArgumentParser()
 p.add_argument('--output',type=Path,required=True)
 p.add_argument('--limit',type=int,default=12)
 p.add_argument('--offset',type=int,default=0)
 args=p.parse_args()
 pending=json.loads((ROOT/'data/chile69_pending.json').read_text())['candidates']
 reviewed=json.loads((ROOT/'data/chile69_reviewed.json').read_text())
 result=run(Fetcher(),pending,reviewed,args.limit,args.offset)
 args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(json.dumps({k:v for k,v in result.items() if k not in ('records','discovered')},ensure_ascii=False))
 print('Enlaces nuevos:',len(result['discovered']))
 for item in result['discovered']:print('Candidato público:',item['url'])
 print('Consultas con contenido:',sum(r['status'] in ('ok','requiere revisión') for r in result['records']))
if __name__=='__main__':main()
