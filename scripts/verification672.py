#!/usr/bin/env python3
"""SaleGo 6.7.2: review-only network audit; explicit human-reviewed publication."""
import argparse, collections, datetime as dt, hashlib, json, re, time, unicodedata
import urllib.request, urllib.error, urllib.robotparser
from urllib.parse import urlsplit, urljoin, urlunsplit, parse_qsl, urlencode
from pathlib import Path
from multibanco671 import HOSTS, PORTALS, UA, safe, read, write, day_now, Text, NoRedirect, ROOT, load_existing

ALTERNATIVES=[('BancoEstado','https://nwm.bancoestado.cl/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/bieneeeneficios-que-te-vienen-bien---bancoestado-personas.html'),('Santander','https://banco.santander.cl/beneficios?slug=mindset')]
TRACK={'utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','fbclid'}
PRIORITY={b:i for i,b in enumerate(('MACHBANK','BancoEstado','Santander','Banco de Chile','Banco Falabella','Tenpo','Itaú','Scotiabank','Bci'))}

def norm(x):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',str(x)).encode('ascii','ignore').decode().lower())
def urlkey(u):
 p=urlsplit(u); q=urlencode(sorted((k,v) for k,v in parse_qsl(p.query,keep_blank_values=True) if k.lower() not in TRACK)); return urlunsplit(('https',p.netloc.lower(),p.path.rstrip('/') or '/',q,''))
def key(o):return o['bank'],urlkey(o['url'])
def merchant(o):return norm(o.get('bank')),norm(o.get('name'))
def fingerprint(o):return merchant(o),norm(o.get('card')),norm(o.get('discount')),tuple(sorted(o.get('days') or [])),tuple(sorted(o.get('channels') or [])),o.get('start'),o.get('end')
def validate(o):
 if o.get('reviewed672') is not True or not safe(o.get('bank'),o.get('url')):raise ValueError('fuente o aprobación inválida')
 if not all(isinstance(o.get(k),str) and o[k].strip() for k in ('id','name','category','card','discount','terms','review_note')):raise ValueError('ficha incompleta')
 if not (o['id'].startswith(('itau672-','estado672-','mach671-'))):raise ValueError('ID fuera del suplemento')
 if not re.fullmatch(r'(?:[1-9][0-9]?|100)%',o['discount']):raise ValueError('tipo de descuento no compatible')
 if not isinstance(o.get('days'),list) or not o['days'] or any(type(d)!=int or not 0<=d<=6 for d in o['days']):raise ValueError('días inválidos')
 if not isinstance(o.get('channels'),list) or not o['channels'] or not set(o['channels'])<={'online','presencial'}:raise ValueError('canales inválidos')
 s,e,c=(dt.date.fromisoformat(o[k]) for k in ('start','end','checked'))
 if s>e:raise ValueError('vigencia invertida')
 return s,e,c

def merge(base,others,reviewed,today):
 if not isinstance(base,list) or not base or not isinstance(others,list) or not isinstance(reviewed,list):raise ValueError('catálogo inválido')
 dates={}; ids=set()
 for o in reviewed:
  dates[o['id']]=validate(o)
  if o['id'] in ids:raise ValueError('ID de suplemento duplicado')
  ids.add(o['id'])
 # Explicitly managed records only; preserve every unrelated existing record.
 # Reserved IDs removed even when expired; retired old MACH IDs remain managed.
 managed=ids|{'mach671-mcd-credito','mach671-mcd-debito'}
 existing=[o for o in base if o.get('id') not in managed]; outside=existing+others
 outside_ids={o.get('id') for o in outside}; outside_urls={key(o) for o in outside if safe(o.get('bank'),o.get('url'))}; outside_names={merchant(o) for o in outside if o.get('name')}; added=[]; decisions=[]; seen_f=set();seen_u=set()
 for o in reviewed:
  s,e,c=dates[o['id']]; k=key(o); f=fingerprint(o); reason='incorporado'
  if not s<=today<=e:reason='fuera de vigencia'
  elif not 0<=(today-c).days<=7:reason='revisión manual vencida o futura'
  elif o['id'] in outside_ids or k in outside_urls or merchant(o) in outside_names:reason='posible duplicado/variante externa; revisar'
  elif f in seen_f or k in seen_u:reason='duplicado en suplemento; revisar'
  if reason=='incorporado':added.append(o);seen_f.add(f);seen_u.add(k)
  decisions.append({'id':o['id'],'bank':o['bank'],'name':o['name'],'decision':reason})
 return existing+added,decisions

class SourceError(ValueError):pass
class Evidence(Text):
 def __init__(self):super().__init__();self.kind=None;self.buf=[];self.structured=[];self.meta=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if t=='script' and (d.get('type')=='application/ld+json' or d.get('id')=='__NEXT_DATA__'):self.kind='json';self.buf=[]
  if t=='meta' and d.get('property') in ('og:title','og:description'):self.meta.append(d.get('content','')[:500])
  super().handle_starttag(t,a)
 def handle_data(self,d):
  if self.kind and sum(map(len,self.buf))<250000:self.buf.append(d)
  super().handle_data(d)
 def handle_endtag(self,t):
  if t=='script' and self.kind:
   try:
    obj=json.loads(''.join(self.buf)); stack=[obj];visited=0
    while stack and visited<4000:
     v=stack.pop();visited+=1
     if isinstance(v,dict):
      for k,x in v.items():
       if k.lower() in ('name','description','validfrom','validthrough','pricevaliduntil','startdate','enddate','title','termsandconditions') and isinstance(x,str):self.structured.append(x[:700])
       elif isinstance(x,(list,dict)):stack.append(x)
     elif isinstance(v,list):stack.extend(v[:1000])
   except (ValueError,RecursionError):pass
   self.kind=None;self.buf=[]
  super().handle_endtag(t)

class Fetcher:
 def __init__(self):self.opener=urllib.request.build_opener(NoRedirect());self.robots={};self.last={}
 def raw(self,bank,url,delay=2,robots=False):
  if not safe(bank,url):raise SourceError('dominio no autorizado')
  h=urlsplit(url).netloc;time.sleep(max(0,delay-(time.monotonic()-self.last.get(h,0))));self.last[h]=time.monotonic()
  with self.opener.open(urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'text/plain,*/*;q=0.1' if robots else 'text/html,application/xhtml+xml,text/plain'}),timeout=15) as r:
   mime=r.headers.get_content_type();allowed={'text/plain','text/html','application/xhtml+xml'}|({'application/octet-stream'} if robots else set())
   if mime not in allowed:raise SourceError('tipo de contenido no admitido: '+mime)
   cap=512000 if robots else 6000000;b=r.read(cap+1)
   if len(b)>cap:raise SourceError('respuesta excede límite de tamaño')
   try:return b.decode(r.headers.get_content_charset() or 'utf-8',errors='replace')
   except LookupError:return b.decode('utf-8',errors='replace')
 def robots_for(self,bank,url):
  host=urlsplit(url).netloc
  if host not in self.robots:
   r=urllib.robotparser.RobotFileParser(); target='https://'+host+'/robots.txt'
   for hop in range(4):
    try:
     text=self.raw(bank,target,robots=True)
     if '<html' in text[:1000].lower() or (text.strip() and not re.search(r'(?im)^\s*(user-agent|sitemap|#)\s*[: ]',text)):raise SourceError('robots.txt no interpretable; revisión manual')
     r.parse(text.splitlines());break
    except urllib.error.HTTPError as e:
     if e.code==404:r.parse(['User-agent: *','Disallow:']);break
     if e.code not in (301,302,303,307,308) or not e.headers.get('Location'):raise
     target=urljoin(target,e.headers['Location'])
     if not safe(bank,target) or urlsplit(target).path!='/robots.txt':raise SourceError('redirección robots no autorizada')
   else:raise SourceError('demasiadas redirecciones robots')
   self.robots[host]=r
  return self.robots[host]
 def __call__(self,bank,url):
  for hop in range(4):
   if not safe(bank,url):raise SourceError('redirección no autorizada')
   r=self.robots_for(bank,url)
   if not r.can_fetch(UA,url):raise PermissionError('robots.txt no autoriza consulta')
   delay=max(2,r.crawl_delay(UA) or 0)
   rr=r.request_rate(UA)
   if rr and rr.requests:delay=max(delay,rr.seconds/rr.requests)
   if delay>30:raise SourceError('intervalo robots demasiado largo; revisión manual')
   try:
    for attempt in range(2):
     try:html=self.raw(bank,url,delay);break
     except urllib.error.HTTPError as e:
      if e.code not in (429,500,502,503,504) or attempt:raise
      wait=e.headers.get('Retry-After','4');wait=int(wait) if wait.isdigit() else 61
      if wait>30:raise
      time.sleep(max(2,wait))
     except (TimeoutError,urllib.error.URLError):
      if attempt:raise
      time.sleep(4)
    p=Evidence();p.feed(html);p.close();return url,' '.join(' '.join(p.parts).split()),p.links,p.structured[:40],p.meta
   except urllib.error.HTTPError as e:
    if e.code not in (301,302,303,307,308) or not e.headers.get('Location'):raise
    url=urljoin(url,e.headers['Location'])
  raise SourceError('demasiadas redirecciones')

MONTHS='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
def hints(bank,text,structured):
 # Signals are evidence for manual review, never approval or definitive dates.
 t=' '.join(text.split()); lower=t.lower(); flags=[]
 if '${' in t or 'cargando detalle del beneficio' in lower:flags.append('contenido dinámico incompleto')
 if bank=='Tenpo' and 'noviembre' in lower and 'diciembre' in lower:flags.append('posible contradicción de mes')
 if bank=='Tenpo' and re.search(r'cuotas sin inter[eé]s|tenpesos|reintegro|comisi[oó]n',lower):flags.append('beneficio no necesariamente descuento directo')
 anchors={'Itaú':r'\bbeneficio\b|\brestricciones\b|v[aá]lido desde','Tenpo':r'promoci[oó]n v[aá]lida|v[aá]lid[ao] desde|revisa t[eé]rminos','MACHBANK':r'promoci[oó]n de|bases y condiciones','Banco de Chile':r't[eé]rminos y condiciones|detalles de','Banco Falabella':r'cargando detalle|t[eé]rminos y condiciones','BancoEstado':r'vigencia|medios de pago|promoci[oó]n consiste'}.get(bank,r't[eé]rminos y condiciones|vigencia')
 matches=list(re.finditer(anchors,t,re.I)); excerpts=[t[max(0,m.start()-80):m.start()+1000] for m in matches[:10]]
 dates=list(dict.fromkeys(re.findall(r'\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b|\b\d{1,2}\s+de\s+(?:'+'|'.join(MONTHS)+r')\s+(?:de\s+)?20\d{2}\b',lower)))[:30]
 return {'flags':flags,'date_hints':dates,'terms_excerpts':excerpts,'structured_hints':structured,'percent_hints':list(dict.fromkeys(re.findall(r'\b\d{1,3}\s*%',t)))[:30]}

def audit(seed,existing,fetch,limit=250,reviewed=(),live=()):
 records=[dict(r,origin='informe671') for r in seed['records']]+[dict(r,origin='enlace671') for r in seed['discovered_candidates']]
 known_seed={key(r) for r in records if safe(r.get('bank'),r.get('url'))}
 for r in live:
  if safe(r.get('bank'),r.get('url')) and key(r) not in known_seed:records.append(dict(bank=r['bank'],url=r['url'],origin='pendientes actuales'));known_seed.add(key(r))
 for b,u in ALTERNATIVES+[(r['bank'],r['url']) for r in reviewed]:
  if (b,urlkey(u)) not in known_seed:records.append(dict(bank=b,url=u,origin='fuente adicional'));known_seed.add((b,urlkey(u)))
 counts=collections.Counter(key(r) for r in records if safe(r.get('bank'),r.get('url')));known={key(r) for r in existing if safe(r.get('bank'),r.get('url'))};review_keys={key(r) for r in reviewed}; cache={};out=[]; deadline=time.monotonic()+2100
 # Recover prior failures/untouched sources first; then bank priority; all occurrences preserved.
 for r in sorted(records,key=lambda r:(0 if r.get('status') in ('consulta no completada','pendiente de turno') else 1,PRIORITY.get(r.get('bank'),99))):
  b,u=r.get('bank'),r.get('url'); row={k:r[k] for k in ('bank','url','origin','row','reason','status','error','http') if k in r};row['previous_status']=row.pop('status',None);row['previous_error']=row.pop('error',None);row['previous_http']=row.pop('http',None);row['decision']='REVISIÓN HUMANA; NO PUBLICAR AUTOMÁTICAMENTE'
  if not safe(b,u):row['status']='URL no autorizada';out.append(row);continue
  k=key(r);row.update(shared_url_count=counts[k],catalog_url_match=k in known,manual_review_record=k in review_keys)
  if k not in cache and len(cache)<limit and time.monotonic()<deadline:
   try:
    final,text,links,structured,meta=fetch(b,u);ev=hints(b,text,structured)
    cache[k]=dict(status='contenido para revisión' if len(text)>=200 else 'contenido insuficiente',final_url=final,sha256=hashlib.sha256(text.encode()).hexdigest(),text_excerpt=text[:1500],meta=meta,**ev)
   except Exception as e:
    msg=str(e)[:200] if isinstance(e,(SourceError,PermissionError)) else type(e).__name__;cache[k]=dict(status='consulta no completada',error=type(e).__name__,detail=msg,http=getattr(e,'code',None))
  row.update(cache.get(k,{'status':'pendiente de turno'}));out.append(row)
 return dict(original_records=len(seed['records']),original_candidates=len(seed['discovered_candidates']),total=len(records),unique_urls=len(counts),consulted=len(cache),approved=0,records=out)

def main():
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['merge','audit']);p.add_argument('--output');p.add_argument('--limit',type=int,default=250);a=p.parse_args();reviewed=read(ROOT/'data/verification672_reviewed.json')
 if a.mode=='merge':
  base=ROOT/'site/ofertas.json';others=[]
  for f in ('itau_expansion.json','tenpo_59.json'):
   if (ROOT/'site'/f).exists():others+=read(ROOT/'site'/f)
  rows,decisions=merge(read(base),others,reviewed,day_now());write(base,rows)
  for d in decisions:print(d['name'],d['id'],d['decision'])
  print('Suplemento 6.7.2:',sum(d['decision']=='incorporado' for d in decisions))
 else:
  if not a.output:p.error('--output requerido')
  live=ROOT/'data/pendientes.json';result=audit(read(ROOT/'data/verification672_seed.json'),load_existing(ROOT),Fetcher(),max(0,min(a.limit,250)),reviewed,read(live) if live.exists() else []);write(a.output,result);print('Registros:',result['total'],'consultas:',result['consulted'],'aprobaciones automáticas: 0')
if __name__=='__main__':main()
