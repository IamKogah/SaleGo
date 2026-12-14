"""Smart Refresh 6.9: renewal queue and bounded read-only evidence collection."""
import argparse
import collections
import datetime as dt
import hashlib
import os
import re
import time
from pathlib import Path

from precision673 import ROOT, Fetcher, chile_detail_links, hints, read, write, validate, day_now, urlkey

from smart_dynamic69 import DynamicFetcher

BANK='Banco de Chile'
MAX_AGE=7
MAX_LIMIT=24

def detail(url):
    links=chile_detail_links('https://sitiospublicos.bancochile.cl/personas/beneficios/todos-los-beneficios',[url],1)
    return links[0] if links else None

def date(value):
    if not isinstance(value,str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',value):
        raise ValueError('fecha no válida')
    return dt.date.fromisoformat(value)

def queue(reviewed,today):
    """Separate commercial end, review deadline and explicit calendar window."""
    result=[]
    seen=set()
    for offer in reviewed:
        if not isinstance(offer,dict):
            raise ValueError('ficha no válida')
        oid=offer.get('id')
        if not isinstance(oid,str) or not oid.startswith('chile69-') or oid in seen:
            raise ValueError('ID Chile inválido o duplicado')
        seen.add(oid)
        row={k:offer.get(k) for k in ('id','name','url','checked','end','discount','card','days','channels','cap_clp','cap_scope','cap_period','minimum_clp','review_source')}
        row.update(decision='REVISIÓN HUMANA; NO RENOVAR AUTOMÁTICAMENTE',status='sin consultar')
        try:
            validate(offer)
            start,end,checked=(date(offer[k]) for k in ('start','end','checked'))
            canonical=detail(offer['url'])
            if not canonical or canonical!=urlkey(offer['url']):
                raise ValueError('URL de detalle no válida')
            deadline=min(end,checked+dt.timedelta(days=MAX_AGE))
            if 'dates' in offer:
                dates=offer['dates']
                if not isinstance(dates,list) or not dates:
                    raise ValueError('ventana explícita vacía')
                parsed=[date(d) for d in dates]
                if any(d<start or d>end or (d.weekday()+1)%7 not in offer['days'] for d in parsed):
                    raise ValueError('fecha explícita incompatible')
                deadline=min(deadline,max(parsed))
            left=(deadline-today).days
            row.update(review_deadline=deadline.isoformat(),days_left=left,canonical_url=canonical)
            if checked>today:
                row['priority']='fecha futura inválida'
            elif end<today:
                row['priority']='vigencia terminada'
            elif left<0:
                row['priority']='revisión vencida'
            elif left<=2:
                row['priority']='urgente'
            elif left<=7:
                row['priority']='programada'
            else:
                row['priority']='no requerida'
        except (ValueError,TypeError,KeyError):
            row['priority']='ficha inválida'
        result.append(row)
    return result

def run(reviewed,today,fetch,limit=MAX_LIMIT,offset=None,max_seconds=660):
    rows=queue(reviewed,today)
    eligible=sorted([r for r in rows if r['priority'] in ('revisión vencida','urgente','programada')],
                    key=lambda r:(r['days_left'],r['id']))
    # Automatic runs prioritize imminent deadlines; manual offsets remain useful for auditing any block.
    n=max(0,min(MAX_LIMIT,int(limit)))
    shift=max(0,int(offset))%len(eligible) if eligible and offset is not None else 0
    if offset is not None:
        planned=(eligible[shift:]+eligible[:shift])[:n]
    else:
        planned=[]
        # Rotate only within the same urgency band; do not skip urgent rows for later ones.
        for band in ('revisión vencida','urgente','programada'):
            group=[r for r in eligible if r['priority']==band]
            remaining=n-len(planned)
            if not group or remaining<=0:
                continue
            start=(today.toordinal()*max(1,remaining))%len(group)
            planned.extend((group[start:]+group[:start])[:remaining])
    deadline=time.monotonic()+max(0,max_seconds)
    cache={}
    for r in planned:
        if time.monotonic()>=deadline:
            break
        u=r['canonical_url']
        if u not in cache:
            try:
                final,body,links,structured,meta=fetch(BANK,u)
                if detail(final)!=u:
                    cache[u]={'status':'redirección a otra ficha'}
                elif len(body)<200:
                    cache[u]={'status':'contenido insuficiente'}
                else:
                    ev=hints(BANK,body,structured)
                    cache[u]={'status':'contenido dinámico incompleto' if 'contenido dinámico incompleto' in ev['flags'] else 'evidencia para revisión',
                        'sha256':hashlib.sha256(body.encode()).hexdigest(),
                        'percent_hints':ev['percent_hints'],'date_hints':ev['date_hints'],
                        'flags':ev['flags'],'terms_excerpts':ev['terms_excerpts'][:3],
                        'structured_hints':ev['structured_hints'][:10],'meta':meta[:4]}
            except Exception as exc:
                cache[u]={'status':'consulta no completada','error':type(exc).__name__,'http':getattr(exc,'code',None)}
        r.update(cache[u])
        if 'percent_hints' in r:
            r['expected_percent_seen']=r['discount'].split()[0].replace(' ','') in {p.replace(' ','') for p in r['percent_hints']}
    priorities=dict(collections.Counter(r['priority'] for r in rows))
    statuses=dict(collections.Counter(r['status'] for r in rows))
    return {'date':today.isoformat(),'total':len(rows),'eligible':len(eligible),'planned':len(planned),
            'attempted':sum(r['status']!='sin consultar' for r in rows),'offset':shift,'selection':'prioridad y rotación por grupo' if offset is None else 'offset manual',
            'priorities':priorities,'statuses':statuses,'renewed':0,'published':0,'records':rows,
            'dynamic':fetch.diagnostics() if hasattr(fetch,'diagnostics') else {}}

def summary(report):
    lines=['## Smart Refresh 6.9 — '+report['date'],'',
        'Fichas: '+str(report['total'])+' · Por revisar: '+str(report['eligible'])+' · Consultadas: '+str(report['attempted']),
        '', 'Renovaciones automáticas: 0. Publicaciones automáticas: 0.',
        '', '### Prioridad', '']
    lines.extend('- '+k+': '+str(v) for k,v in sorted(report['priorities'].items()))
    lines.extend(['','### Evidencia',''])
    lines.extend('- '+k+': '+str(v) for k,v in sorted(report['statuses'].items()))
    if report.get('dynamic'):
        lines.extend(['','### Recolector dinámico',''])
        lines.extend('- '+k+': '+str(v) for k,v in sorted(report['dynamic'].items()))
    lines.extend(['','### Próximas acciones','',
        'Revisar manualmente porcentaje, días, canal, tarjetas, vigencia, límites y restricciones contra las fuentes originales. Una respuesta HTTP o la presencia del porcentaje no demuestra elegibilidad. No modificar checked ni dates sin aprobación.'])
    return '\n'.join(lines)+'\n'

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output',required=True)
    p.add_argument('--limit',type=int,default=MAX_LIMIT)
    p.add_argument('--offset',type=int,default=None)
    a=p.parse_args()
    report=run(read(ROOT/'data/chile69_reviewed.json'),day_now(),DynamicFetcher(),a.limit,a.offset)
    write(a.output,report)
    md=summary(report)
    print(md)
    if target:=os.environ.get('GITHUB_STEP_SUMMARY'):
        with Path(target).open('a',encoding='utf-8') as f:f.write(md)
if __name__=='__main__':main()
