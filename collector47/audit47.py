"""Incremental read-only Itaú audit; outputs evidence and revalidation proposals."""
import argparse, datetime as dt, hashlib, json
from pathlib import Path
from zoneinfo import ZoneInfo
import deep, smart, precision, multibanco as multi
from panel import build

def dump(p,data):p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def hashes(root):
 paths=[root/'data'/n for n in ('radar.sqlite3','aprobadas.json','pendientes.json')]+[root/'site'/n for n in ('ofertas.json','estado.json','itau_precision.json')]
 return {str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in paths if p.is_file()}
def extract(bank,u,page,day):
 row=deep.extract(bank,u,page,day); p=precision.precision(row['excerpt']);row['evidence']['precision']=p
 if p['soft_error'] or p['unresolved_date_exclusions']:
  row['record']=None;row['reason']='Página de error o exclusiones de fecha sin resolver'
 return row

def run(root,output,previous,day,limit=12,fetcher=None):
 root=Path(root).resolve();out=Path(output).resolve()
 if out.is_relative_to(root) and out.parent!=root:raise ValueError('Salida debe estar separada')
 out.mkdir(parents=True,exist_ok=False);before=hashes(root)
 state=json.loads(Path(previous).read_text());queue=state['queue']; counts=queue['Itaú']; reference={x['url']:x for x in precision.references()}; bank='Itaú';base,host=multi.SOURCES[bank];f=fetcher or deep.DeepFetcher(deep.core,auth='');errors=[];rows=[];proposed=[];attempts=[]
 # Retain the original 96 unreviewed URLs and discover new public detail links.
 counts={u:int(n) for u,n in counts.items() if multi.detail(bank,u) and type(n) is int and n>=0}
 for portal in (base,'https://itaubeneficios.cl/ruta-gourmet-legend/'):
  if host in getattr(f,'stopped',set()):break
  try:
   for u in multi.links(bank,portal,f(portal,host).links):counts.setdefault(u,0)
  except Exception as e:
   errors.append({'url':portal,'error':str(e)[:300]})
   if smart.blocked(e):break
 # Original order is preserved by JSON; never discard progress of other banks.
 order=sorted((u for u in counts if u not in reference),key=lambda u:counts[u]);selected=order[:limit]
 for u in list(reference)+selected:
  if host in getattr(f,'stopped',set()):break
  attempts.append(u)
  try:
   row=extract(bank,u,f(u,host),day);rows.append(row)
   if u in reference:
    try:
     new=precision.reviewed_record(row);old=precision.reviewed_record(reference[u]);
     # Recheck only exact original offer; changed text always requires fresh review.
     if row['hash']!=reference[u]['hash'] or any(new[k]!=old[k] for k in ('id','name','url','start','end','discount','days','excluded_dates','cap_clp','card')):raise ValueError('Texto o condiciones cambiaron; revisión manual')
     if new['end']>=day:proposed.append(new)
    except ValueError as e:row['reason']=str(e)
  except Exception as e:
   errors.append({'url':u,'error':str(e)[:300]})
   if smart.blocked(e):break
  finally:counts[u]=counts.get(u,0)+1
 queue[bank]=counts
 if before!=hashes(root):raise RuntimeError('Producción cambió durante auditoría')
 info={'version':'4.7','date':day,'sources':{bank:{'discovered':len(counts),'checked':len(rows),'structured':sum(r['record'] is not None for r in rows),'errors':errors}},'attempts':len(attempts),'review_count':len(rows),'remaining_unattempted':sum(n==0 for n in counts.values()),'revalidated_proposals':len(proposed),'published':0,'production_untouched':True,'sha256':before}
 for n,v in [('informe.json',info),('candidatos.json',rows),('progreso.json',state),('itau_revalidado_PROPUESTA.json',proposed)]:dump(out/n,v)
 build(rows,info,out/'panel.html');print(json.dumps(info,ensure_ascii=False,indent=2));return info
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--output',default='audit47');p.add_argument('--previous',default=str(Path(__file__).with_name('progreso.json')));p.add_argument('--limit',type=int,choices=[6,12],default=12);a=p.parse_args();deep.core.HTML=deep.ScopedHTML
 run(deep.core.ROOT,a.output,a.previous,dt.datetime.now(ZoneInfo('America/Santiago')).date().isoformat(),a.limit)
