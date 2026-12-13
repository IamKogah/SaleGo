#!/usr/bin/env python3
"""Read-only source triage and conservative, reviewed supplement merge."""
import argparse, collections, datetime as dt, hashlib, json, re, time, urllib.request, urllib.error, urllib.robotparser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, urljoin
from html.parser import HTMLParser
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]
HOSTS={'Bci':{'www.bci.cl'},'Itaú':{'itaubeneficios.cl','www.itaubeneficios.cl'},'Tenpo':{'www.tenpo.cl','tenpo.cl'},'Banco de Chile':{'sitiospublicos.bancochile.cl','www.bancochile.cl'},'Banco Falabella':{'www.bancofalabella.cl','bancofalabella.cl'},'MACHBANK':{'www.machbank.cl','machbank.cl'},'Scotiabank':{'www.scotiabankchile.cl','scotiabankchile.cl'},'Santander':{'banco.santander.cl'},'BancoEstado':{'nwm.bancoestado.cl','investor.bancoestado.cl','www.bancoestado.cl'}}
PORTALS={'Itaú':'https://itaubeneficios.cl/beneficios/beneficios-y-descuentos/','Tenpo':'https://www.tenpo.cl/beneficios','Banco de Chile':'https://sitiospublicos.bancochile.cl/personas/beneficios/categoria?search=restaurantes','Banco Falabella':'https://www.bancofalabella.cl/descuentos','MACHBANK':'https://www.machbank.cl/beneficios','Scotiabank':'https://www.scotiabankchile.cl/wealth-management/beneficios/mishka','Santander':'https://banco.santander.cl/beneficios','BancoEstado':'https://investor.bancoestado.cl/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/todos-beneficios.html'}
UA='SaleGoBot/1.0'
def day_now():return dt.datetime.now(ZoneInfo('America/Santiago')).date()
def read(p):return json.loads(Path(p).read_text(encoding='utf-8'))
def write(p,x):
 p=Path(p);tmp=p.with_suffix(p.suffix+'.tmp');tmp.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');tmp.replace(p)
def safe(bank,url):
 try:
  u=urlsplit(url);return u.scheme=='https' and u.netloc.lower() in HOSTS.get(bank,set()) and not u.username and not u.password
 except (ValueError,TypeError):return False
def canonical(url):
 u=urlsplit(url);return urlunsplit((u.scheme.lower(),u.netloc.lower(),u.path.rstrip('/') or '/',u.query,''))
def key(o):return (o['bank'],canonical(o['url']))
def load_existing(root):
 out=[]
 for name in ('ofertas.json','itau_expansion.json','tenpo_59.json'):
  p=root/'site'/name
  if p.exists():
   a=read(p)
   if not isinstance(a,list):raise ValueError('catálogo inválido: '+name)
   out+=a
 return out
def merge(base,others,reviewed,today):
 if not isinstance(base,list) or not base:raise ValueError('catálogo base vacío o inválido')
 managed={o['id'] for o in reviewed}; existing=[o for o in base if o.get('id') not in managed]; ids={o['id'] for o in existing+others}; urls={key(o) for o in existing+others}; added=[]
 for o in reviewed:
  if o.get('reviewed671') is not True or not safe(o['bank'],o['url']):raise ValueError('ficha no autorizada')
  start,end,checked=[dt.date.fromisoformat(o[k]) for k in ('start','end','checked')]
  if not start<=today<=end or not 0<=(today-checked).days<=7:continue
  if o['id'] in ids or key(o) in urls:continue
  if not all(isinstance(o.get(k),str) and o[k] for k in ('id','name','category','card','discount','terms')):raise ValueError('ficha incompleta')
  if not o.get('days') or any(type(x)!=int or not 0<=x<=6 for x in o['days']):raise ValueError('días inválidos')
  added.append(o);ids.add(o['id']);urls.add(key(o))
 return existing+added,added
class Text(HTMLParser):
 def __init__(self):super().__init__();self.skip=0;self.parts=[];self.links=[]
 def handle_starttag(self,t,a):
  if t in ('script','style','noscript'):self.skip+=1
  if t=='a' and dict(a).get('href'):self.links.append(dict(a)['href'])
 def handle_endtag(self,t):
  if t in ('script','style','noscript'):self.skip=max(0,self.skip-1)
 def handle_data(self,d):
  if not self.skip:self.parts.append(d)
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a,**kw):return None
class Fetcher:
 def __init__(self):self.opener=urllib.request.build_opener(NoRedirect());self.robots={};self.last={}
 def raw(self,bank,url,delay=2):
  if not safe(bank,url):raise ValueError('dominio no autorizado')
  host=urlsplit(url).netloc;time.sleep(max(0,delay-(time.monotonic()-self.last.get(host,0))));self.last[host]=time.monotonic()
  with self.opener.open(urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'text/html,text/plain'}),timeout=15) as r:
   if r.headers.get_content_type() not in ('text/html','text/plain','application/xhtml+xml'):raise ValueError('tipo no admitido')
   b=r.read(2000001)
   if len(b)>2000000:raise ValueError('respuesta demasiado grande')
   return b.decode(r.headers.get_content_charset() or 'utf-8',errors='replace')
 def robots_for(self,bank,url):
  host=urlsplit(url).netloc
  if host not in self.robots:
   r=urllib.robotparser.RobotFileParser()
   try:r.parse(self.raw(bank,'https://'+host+'/robots.txt').splitlines())
   except urllib.error.HTTPError as e:
    if e.code==404:r.parse(['User-agent: *','Disallow:'])
    else:raise
   self.robots[host]=r
  return self.robots[host]
 def __call__(self,bank,url):
  for hop in range(4):
   if not safe(bank,url):raise ValueError('redirección no autorizada')
   r=self.robots_for(bank,url)
   if not r.can_fetch(UA,url):raise PermissionError('robots.txt')
   try:
    for attempt in range(2):
     try:html=self.raw(bank,url,max(2,r.crawl_delay(UA) or 0));break
     except urllib.error.HTTPError as e:
      if e.code not in (429,500,502,503,504) or attempt:raise
      wait=e.headers.get('Retry-After','4');wait=int(wait) if wait.isdigit() else 61
      if wait>30:raise
      time.sleep(max(2,wait))
     except (TimeoutError,urllib.error.URLError):
      if attempt:raise
      time.sleep(4)
    p=Text();p.feed(html);text=' '.join(' '.join(p.parts).split());return url,text,p.links
   except urllib.error.HTTPError as e:
    if e.code not in (301,302,303,307,308) or not e.headers.get('Location'):raise
    url=urljoin(url,e.headers['Location'])
  raise ValueError('demasiadas redirecciones')
def audit(records,existing,fetcher,limit=200):
 deadline=time.monotonic()+2100; counts=collections.Counter(key(o) for o in records if safe(o.get('bank'),o.get('url'))); known={key(o) for o in existing if safe(o.get('bank'),o.get('url'))};cache={};out=[];discovered=set();priority={b:i for i,b in enumerate(PORTALS)}
 for i,o in sorted(enumerate(records,1),key=lambda z:(priority.get(z[1].get('bank'),99),z[0])):
  bank,url=o.get('bank'),o.get('url');row={'row':i,'bank':bank,'url':url,'reason':o.get('reason'),'decision':'NO PUBLICAR AUTOMÁTICAMENTE'}
  if not safe(bank,url):row['status']='URL no autorizada';out.append(row);continue
  k=key(o);row.update(shared_url_count=counts[k],catalog_url_match=k in known)
  if k not in cache and len(cache)<limit and time.monotonic()<deadline:
   try:
    final,text,links=fetcher(bank,url);
    if o.get('reason')=='portal para descubrimiento manual':
     for href in links:
      candidate=urljoin(final,href)
      if safe(bank,candidate) and any(part in urlsplit(candidate).path for part in ('/detalle/','/promociones/','/beneficios/','/descuentos/','/gourmet/')) and canonical(candidate)!=canonical(final):
       discovered.add((bank,canonical(candidate)))
    cache[k]={'status':'contenido para revisión' if len(text)>=200 else 'contenido insuficiente','final_url':final,'sha256':hashlib.sha256(text.encode()).hexdigest(),'text_excerpt':text[:1200], 'terms_hint':text[max(0,m.start()-120):m.start()+900] if (m:=re.search(r'bases y condiciones|términos y condiciones|vigente desde|promoción válida',text,re.I)) else ''}
   except Exception as e:cache[k]={'status':'consulta no completada','error':type(e).__name__,'http':getattr(e,'code',None)}
  row.update(cache.get(k,{'status':'pendiente de turno'}));out.append(row)
 return {'total':len(records),'unique_urls':len(counts),'consulted':len(cache),'approved':0,'discovered_candidates':[{'bank':b,'url':u,'decision':'NO PUBLICAR AUTOMÁTICAMENTE'} for b,u in sorted(discovered)[:500]],'records':out}
def main():
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['merge','audit']);p.add_argument('--output');p.add_argument('--limit',type=int,default=150);a=p.parse_args()
 if a.mode=='merge':
  base=ROOT/'site/ofertas.json';old=read(base);others=[]
  for f in ('itau_expansion.json','tenpo_59.json'):
   if (ROOT/'site'/f).exists():others+=read(ROOT/'site'/f)
  rows,added=merge(old,others,read(ROOT/'data/multibanco671.json'),day_now());write(base,rows);print('Suplemento 6.7.1:',len(added))
 else:
  seed=read(ROOT/'data/quality671_seed.json')['records'];live=ROOT/'data/pendientes.json';records=list(seed)
  if live.exists():
   known={key(o) for o in seed if safe(o.get('bank'),o.get('url'))}
   for o in read(live):
    if safe(o.get('bank'),o.get('url')) and key(o) not in known:records.append(o);known.add(key(o))
  records += [{'bank':b,'url':u,'reason':'portal para descubrimiento manual'} for b,u in PORTALS.items() if not any(o.get('bank')==b and o.get('url')==u for o in records)]
  result=audit(records,load_existing(ROOT),Fetcher(),max(0,min(a.limit,250)));write(a.output,result);print('Registros:',result['total'],'consultas:',result['consulted'],'aprobaciones automáticas: 0')
if __name__=='__main__':main()
