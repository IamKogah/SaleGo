#!/usr/bin/env python3
"""SaleGo 6.7.3: review-only network audit; explicit human-reviewed publication."""
import argparse, collections, datetime as dt, hashlib, json, re, time, unicodedata
import urllib.request, urllib.error, urllib.robotparser
from urllib.parse import urlsplit, urljoin, urlunsplit, parse_qsl, urlencode
from pathlib import Path
from multibanco671 import HOSTS, PORTALS, UA, safe, read, write, day_now, Text, NoRedirect, ROOT, load_existing

ALTERNATIVES=[('BancoEstado','https://nwm.bancoestado.cl/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/bieneeeneficios-que-te-vienen-bien---bancoestado-personas.html'),('Santander','https://banco.santander.cl/beneficios?slug=mindset')]
# Public listing sources for evidence only; never approve from a listing alone.
ALTERNATIVES += [('Banco de Chile', u) for u in ["https://sitiospublicos.bancochile.cl/personas/beneficios/todos-los-beneficios","https://sitiospublicos.bancochile.cl/personas/beneficios/campanas/big5-dto","https://sitiospublicos.bancochile.cl/personas/beneficios/sabores?maincat=beneficios%2Fsabores&subcat=beneficios%2Fsabores%2Frestaurantes-y-bares","https://sitiospublicos.bancochile.cl/personas/beneficios/panoramas"]]
ALTERNATIVES += [('Banco de Chile', u) for u in ["https://sitiospublicos.bancochile.cl/personas/beneficios/campanas/forus-travel-black","https://sitiospublicos.bancochile.cl/personas/beneficios/campanas/forus-travel-infinite","https://sitiospublicos.bancochile.cl/personas"]]
TRACK={'utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','fbclid'}
PRIORITY={b:i for i,b in enumerate(('MACHBANK','BancoEstado','Santander','Banco de Chile','Banco Falabella','Tenpo','Itaú','Scotiabank','Bci'))}

def norm(x):return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',str(x)).encode('ascii','ignore').decode().lower())
def urlkey(u):
 p=urlsplit(u); q=urlencode(sorted((k,v) for k,v in parse_qsl(p.query,keep_blank_values=True) if k.lower() not in TRACK)); return urlunsplit(('https',p.netloc.lower(),p.path.rstrip('/') or '/',q,''))
def key(o):return o['bank'],urlkey(o['url'])
def merchant(o):return norm(o.get('bank')),norm(o.get('name'))
def fingerprint(o):return merchant(o),norm(o.get('card')),norm(o.get('discount')),tuple(sorted(o.get('days') or [])),tuple(sorted(o.get('channels') or [])),o.get('start'),o.get('end')
# Reviewed public legal document only. The network fetcher's host policy stays unchanged.
COPEC696 = 'https://bases.somosmach.com/hc/es/articles/51064002363277-Legales-Promociones-Tarjeta-de-Cr%C3%A9dito-MACHBANK-Diciembre-2026'

ACTIVATION_SOURCES={
 ('Banco de Chile', 'https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/mandala-food-bar'),
 ('Banco de Chile', 'https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/aquachile'),
 ('Banco de Chile', 'https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/farmacias-cruz-verde'),
 ('Banco de Chile', 'https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/fundo-sofruco'),
 ('Banco de Chile', 'https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/rent-a-car-mackenna'),
 ('MACHBANK', 'https://bases.somosmach.com/hc/es/articles/51063971022861-Legales-Promociones-PedidosYa-Diciembre-2026'),
 ('Scotiabank', 'https://www.scotiarewards.cl/scclubfront/categoria/mundos/descuentos?beneficio=GASCOAON2025'),
}

def catalog_source(bank,url):
 from activation696 import REGIONAL_SOURCES
 return (bank,url) in REGIONAL_SOURCES or (bank,url) in ACTIVATION_SOURCES or safe(bank,url) or (bank=='MACHBANK' and url in (COPEC696,'https://bases.somosmach.com/hc/es/articles/51063926904973-Legales-Campa%C3%B1as-y-promociones-Vigentes-Diciembre-2026'))

def validate(o):
 if o.get('id')=='mach696-copec-credito' or o.get('url')==COPEC696:
  if (o!=read(ROOT/'data/direct696.json')[0] or o.get('url')!=COPEC696
      or o.get('bank')!='MACHBANK' or not o.get('reviewed672') or o.get('days')!=[6]
      or o.get('discount_kind')!='per_litre' or o.get('clp_per_litre')!=100
      or o.get('usage_limit')!=1 or o.get('usage_period')!='saturday'):
   raise ValueError('Ficha por litro no aprobada')
  return tuple(dt.date.fromisoformat(o[k]) for k in ('start','end','checked'))
 if o.get('reviewed672') is not True or not safe(o.get('bank'),o.get('url')):raise ValueError('fuente o aprobación inválida')
 if not all(isinstance(o.get(k),str) and o[k].strip() for k in ('id','name','category','card','discount','terms','review_note')):raise ValueError('ficha incompleta')
 if not (o['id'].startswith(('itau673-','itau672-','estado672-','mach671-','chile69-'))):raise ValueError('ID fuera del suplemento')
 if o['id'].startswith('chile69-') and (o.get('bank')!='Banco de Chile' or o.get('reviewed69') is not True or not safe('Banco de Chile',o.get('review_source'))):raise ValueError('revisión Banco de Chile inválida')
 # Restricted banking plans remain unpublished until client eligibility is implemented.
 if any(k in o for k in ('required_plan','banking_plan','plan_required')):raise ValueError('plan bancario requiere validación de elegibilidad antes de publicar')
 if o.get('discount_kind')=='additional_percent':
  rate=o.get('rate_percent')
  if not o['id'].startswith('chile69-') or o.get('delivery_app') not in ('Rappi','PedidosYa') or type(rate) is not int or not 1<=rate<=100 or o['discount']!=f'{rate}% adicional':raise ValueError('descuento adicional inválido')
  if o.get('channels')!=['online'] or o.get('cap_period')!='purchase' or type(o.get('cap_clp')) is not int or not 0<o['cap_clp']<=1000000000 or type(o.get('minimum_clp')) is not int or not 0<=o['minimum_clp']<=1000000000:raise ValueError('límites delivery inválidos')
  if o.get('usage_period') not in ('weekly','monthly') or type(o.get('usage_limit')) is not int or o['usage_limit']!=1:raise ValueError('límite de uso inválido')
  if 'coupon' in o and (not isinstance(o['coupon'],str) or not re.fullmatch(r'[A-Z0-9_-]{1,40}',o['coupon'])):raise ValueError('cupón inválido')
 elif o.get('discount_kind')=='delivery_percent':
  rate=o.get('rate_percent')
  if not o['id'].startswith('chile69-') or o.get('delivery_app')!='Justo' or type(rate) is not int or not 1<=rate<=100 or o['discount']!=f'{rate}%':raise ValueError('descuento Justo inválido')
  if o.get('channels')!=['online'] or o.get('cap_period')!='purchase' or type(o.get('cap_clp')) is not int or not 0<o['cap_clp']<=1000000000:raise ValueError('tope Justo inválido')
  if o.get('usage_period')!='monthly' or type(o.get('usage_limit')) is not int or o['usage_limit']!=2:raise ValueError('frecuencia Justo inválida')
  if 'minimum_clp' in o and (type(o['minimum_clp']) is not int or not 0<=o['minimum_clp']<=1000000000):raise ValueError('mínimo Justo inválido')
  if 'coupon' in o and (not isinstance(o['coupon'],str) or not re.fullmatch(r'[A-Z0-9_-]{1,40}',o['coupon'])):raise ValueError('cupón inválido')
 elif o.get('discount_kind')=='retail_additional_percent':
  rate=o.get('rate_percent')
  if not o['id'].startswith('chile69-') or type(rate) is not int or not 1<=rate<=100 or o['discount']!=f'{rate}% adicional':raise ValueError('descuento adicional comercio inválido')
  if any(k in o for k in ('delivery_app','cap_clp','cap_period','cap_scope','minimum_clp','usage_period','usage_limit','coupon')):raise ValueError('no se admiten límites no confirmados en descuento adicional comercio')
 elif o.get('discount_kind')=='variable_percent':
  low,high=o.get('rate_min_percent'),o.get('rate_max_percent')
  if not o['id'].startswith('chile69-') or type(low) is not int or type(high) is not int or not 1<=low<high<=100 or o['discount']!=f'Hasta {high}%':raise ValueError('rango de descuento inválido')
  if not isinstance(o.get('rate_conditions'),str) or not o['rate_conditions'].strip():raise ValueError('condiciones del rango ausentes')
  if any(k in o for k in ('rate_percent','delivery_app','cap_clp','minimum_clp','usage_limit','coupon')):raise ValueError('campos incompatibles con rango')
 elif 'discount_kind' in o or not re.fullmatch(r'(?:[1-9][0-9]?|100)%',o['discount']):raise ValueError('tipo de descuento no compatible')
 if not isinstance(o.get('days'),list) or not o['days'] or any(type(d)!=int or not 0<=d<=6 for d in o['days']):raise ValueError('días inválidos')
 if not isinstance(o.get('channels'),list) or not o['channels'] or not set(o['channels'])<={'online','presencial'}:raise ValueError('canales inválidos')
 s,e,c=(dt.date.fromisoformat(o[k]) for k in ('start','end','checked'))
 if s>e:raise ValueError('vigencia invertida')
 # For confirmed ongoing campaigns start is only a lower bound for the client.
 if 'commercial_start' in o and o['commercial_start'] is None:
  if not o.get('reviewed69') or s!=c or not o.get('dates'):
   raise ValueError('falta ventana verificada')
  for stamp in o['dates']:
   day=dt.date.fromisoformat(stamp)
   if not c<=day<=min(e,c+dt.timedelta(days=7)) or (day.weekday()+1)%7 not in o['days']:
    raise ValueError('fecha fuera de ventana verificada')
 return s,e,c

def validate_restricted_campaign(o):
 # Staging schema only: never bypass the publication guard in validate().
 if o.get('bank')!='Banco de Chile' or o.get('reviewed69') is not True or o.get('required_plan')!='oceano':raise ValueError('plan bancario inválido')
 if not isinstance(o.get('campaign_id'),str) or not re.fullmatch(r'[a-z0-9-]{3,80}',o['campaign_id']):raise ValueError('campaña inválida')
 if o.get('code_required') is not True or o.get('cap_period')!='code' or type(o.get('cap_clp')) is not int or o['cap_clp']<=0:raise ValueError('código o tope inválido')
 if o.get('stackable') is not False or o.get('channels')!=['presencial']:raise ValueError('condiciones de campaña inválidas')
 if 'usage_limit' in o or 'coupon' in o:raise ValueError('no asumir cupos ni almacenar códigos')
 if not safe(o.get('bank'),o.get('url')):raise ValueError('fuente inválida')
 return True

def restricted_campaign_variant(a,b):
 # Structural comparison only; publication remains blocked by validate().
 return (a.get('bank')==b.get('bank')=='Banco de Chile' and a.get('reviewed69') is True and b.get('reviewed69') is True and a.get('required_plan')==b.get('required_plan')=='oceano' and isinstance(a.get('campaign_id'),str) and bool(re.fullmatch(r'[a-z0-9-]{3,80}',a['campaign_id'])) and a['campaign_id']==b.get('campaign_id') and key(a)==key(b) and merchant(a)!=merchant(b) and a.get('id')!=b.get('id'))

def disjoint_channel_variant(a,b):
 return (a.get('bank')==b.get('bank')=='Banco de Chile' and a.get('reviewed69') is True and b.get('reviewed69') is True and merchant(a)==merchant(b) and not set(a['channels']) & set(b['channels']) and not set(a['days']) & set(b['days']))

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
 outside_ids={o.get('id') for o in outside}; outside_urls={key(o) for o in outside if catalog_source(o.get('bank'),o.get('url'))}; outside_names={merchant(o) for o in outside if o.get('name')}; added=[]; decisions=[]; seen_f=set();seen_u=set();seen_rows={}
 for o in reviewed:
  s,e,c=dates[o['id']]; k=key(o); f=fingerprint(o); reason='incorporado'
  if not s<=today<=e:reason='fuera de vigencia'
  elif not 0<=(today-c).days<=7:reason='revisión manual vencida o futura'
  elif o['id'] in outside_ids or k in outside_urls or merchant(o) in outside_names:reason='posible duplicado/variante externa; revisar'
  elif f in seen_f or (k in seen_u and not all(disjoint_channel_variant(o,p) for p in seen_rows[k])):reason='duplicado en suplemento; revisar'
  if reason=='incorporado':added.append(o);seen_f.add(f);seen_u.add(k);seen_rows.setdefault(k,[]).append(o)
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
  if self.kind and sum(map(len,self.buf))+len(d)<=250000:self.buf.append(d)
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

def bounded_read(r,cap,seconds=45):
 deadline=time.monotonic()+seconds; chunks=[]; total=0
 while True:
  if time.monotonic()>deadline:raise SourceError('tiempo máximo de lectura excedido')
  chunk=r.read(min(65536,cap-total+1))
  if not chunk:break
  total+=len(chunk)
  if total>cap:raise SourceError('respuesta excede límite de tamaño')
  chunks.append(chunk)
 return b''.join(chunks)

class Fetcher:
 def __init__(self):self.opener=urllib.request.build_opener(NoRedirect());self.robots={};self.last={}
 def raw(self,bank,url,delay=2,robots=False):
  if not safe(bank,url):raise SourceError('dominio no autorizado')
  h=urlsplit(url).netloc;time.sleep(max(0,delay-(time.monotonic()-self.last.get(h,0))));self.last[h]=time.monotonic()
  with self.opener.open(urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'text/plain,*/*;q=0.1' if robots else 'text/html,application/xhtml+xml,text/plain'}),timeout=15) as r:
   mime=r.headers.get_content_type();allowed={'text/plain','text/html','application/xhtml+xml'}|({'application/octet-stream'} if robots else set())
   if mime not in allowed:raise SourceError('tipo de contenido no admitido: '+mime)
   cap=512000 if robots else (24*1024*1024 if bank=='MACHBANK' else 6000000)
   b=bounded_read(r,cap)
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
def tenpo_section(text):
 # Remove recommendation/footer text; prefer the offer body after the navigation.
 text=re.split(r'Tambi[eé]n te puede interesar|¿A[uú]n no tienes Tenpo',text,maxsplit=1,flags=re.I)[0]
 # Navigation includes generic product labels (e.g. Tenpesos). Keep body only if anchor exists.
 match=re.search(r'(?:Conoce todos nuestros beneficios|Volver a beneficios|Volver a los beneficios|Ver todos los beneficios|Inicio\s*[>›/]?\s*Beneficios)',text,re.I)
 if match:text=text[match.end():]
 return text

def benefit_types(text):
 # Explicit transactional phrases, not bare menu words. Multiple types can coexist.
 patterns={'descuento_directo':r'\d{1,3}\s*%\s*(?:de\s+)?(?:descuento|dcto)|(?:descuento|dcto)\s*(?:de\s+)?\d{1,3}\s*%', 'reintegro':r'(?:reintegro|cashback|devoluci[oó]n)\s*(?:de|del|hasta|por|\$|\d)|(?:gana|acumula|recibe|obt[eé]n)\s+.{0,45}tenpesos', 'cuotas_sin_interes':r'\d+\s+cuotas sin inter[eé]s|\d+\s*CSI\b', 'comision':r'comisi[oó]n\s*(?:de\s*)?(?:\$\s*0|0\s*%)|sin comisi[oó]n', 'precio_fijo':r'(?:por solo|precio especial|a solo)\s*\$\s*\d'}
 return [k for k,p in patterns.items() if re.search(p,text,re.I)] or ['indeterminado']

def hash_flags(rows):
 groups=collections.defaultdict(set)
 for r in rows:
  if r.get('sha256') and safe(r.get('bank'),r.get('url')):groups[(r['bank'],r['sha256'])].add(urlkey(r['url']))
 for r in rows:
  n=len(groups.get((r.get('bank'),r.get('sha256')),()))
  if n>=3:
   r['shared_hash_urls']=n
   r['flags']=list(dict.fromkeys(r.get('flags',[])+['contenido idéntico en URLs distintas; posible plantilla genérica']))
 return [{'bank':b,'sha256':h,'distinct_urls':len(u)} for (b,h),u in groups.items() if len(u)>=3]

def hints(bank,text,structured):
 # Signals are evidence for manual review, never approval or definitive dates.
 t=' '.join(text.split()); lower=t.lower(); flags=[]
 if bank=='Tenpo':t=tenpo_section(t);lower=t.lower()
 if '${' in t or 'cargando detalle del beneficio' in lower:flags.append('contenido dinámico incompleto')
 if bank=='Tenpo' and 'noviembre' in lower and 'diciembre' in lower:flags.append('posible contradicción de mes')
 if bank=='Tenpo' and any(k not in ('descuento_directo','indeterminado') for k in benefit_types(t)):flags.append('beneficio no necesariamente descuento directo')
 anchors={'Itaú':r'\bbeneficio\b|\brestricciones\b|v[aá]lido desde','Tenpo':r'promoci[oó]n v[aá]lida|v[aá]lid[ao] desde|revisa t[eé]rminos','MACHBANK':r'promoci[oó]n de|bases y condiciones','Banco de Chile':r't[eé]rminos y condiciones|detalles de','Banco Falabella':r'cargando detalle|t[eé]rminos y condiciones','BancoEstado':r'vigencia|medios de pago|promoci[oó]n consiste'}.get(bank,r't[eé]rminos y condiciones|vigencia')
 matches=list(re.finditer(anchors,t,re.I)); excerpts=[t[max(0,m.start()-80):m.start()+1000] for m in matches[:10]]
 dates=list(dict.fromkeys(re.findall(r'\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b|\b\d{1,2}\s+de\s+(?:'+'|'.join(MONTHS)+r')\s+(?:de\s+)?20\d{2}\b',lower)))[:30]
 return {'benefit_types':benefit_types(t) if bank=='Tenpo' else [],'flags':flags,'date_hints':dates,'terms_excerpts':excerpts,'structured_hints':structured,'percent_hints':list(dict.fromkeys(re.findall(r'\b\d{1,3}\s*%',t)))[:30]}

def chile_detail_links(source,links,limit=100):
 # Public same-bank detail paths only; strip tracking and fragments, skip plan variants.
 if not safe('Banco de Chile',source):return []
 out=[]; seen=set()
 for raw in links[:2000]:
  if not isinstance(raw,str) or not raw.strip():continue
  try:
   u=urljoin(source,raw);p=urlsplit(u)
   if not safe('Banco de Chile',u) or not re.fullmatch(r'/personas/beneficios/detalle/[a-zA-Z0-9-]+/?',p.path):continue
   if any(k.lower() not in TRACK for k,_ in parse_qsl(p.query,keep_blank_values=True)):continue
   u=urlkey(u)
  except (ValueError,TypeError):continue
  if u in seen:continue
  if len(out)>=max(0,min(limit,100)):break
  seen.add(u);out.append(u)
 return out

def audit(seed,existing,fetch,limit=250,reviewed=(),live=()):
 records=[dict(r,origin=r.get('origin','informe672')) for r in seed['records']]+[dict(r,origin='enlace672') for r in seed['discovered_candidates']]
 known_seed={key(r) for r in records if safe(r.get('bank'),r.get('url'))}
 for r in live:
  if safe(r.get('bank'),r.get('url')) and key(r) not in known_seed:records.append(dict(bank=r['bank'],url=r['url'],origin='pendientes actuales'));known_seed.add(key(r))
 for b,u in ALTERNATIVES+[(r['bank'],r['url']) for r in reviewed]:
  if (b,urlkey(u)) not in known_seed:records.append(dict(bank=b,url=u,origin='fuente adicional'));known_seed.add((b,urlkey(u)))
 counts=collections.Counter(key(r) for r in records if safe(r.get('bank'),r.get('url')));known={key(r) for r in existing if safe(r.get('bank'),r.get('url'))};review_keys={key(r) for r in reviewed}; cache={};out=[];discovered={}; deadline=time.monotonic()+2100
 # Recover prior failures/untouched sources first; then bank priority; all occurrences preserved.
 for r in sorted(records,key=lambda r:(0 if r.get('status') in ('consulta no completada','pendiente de turno') else 1,PRIORITY.get(r.get('bank'),99))):
  b,u=r.get('bank'),r.get('url'); row={k:r[k] for k in ('bank','url','origin','row','reason','status','error','http') if k in r};row['previous_status']=row.pop('status',None);row['previous_error']=row.pop('error',None);row['previous_http']=row.pop('http',None);row['decision']='REVISIÓN HUMANA; NO PUBLICAR AUTOMÁTICAMENTE'
  if not safe(b,u):row['status']='URL no autorizada';out.append(row);continue
  k=key(r);row.update(shared_url_count=counts[k],catalog_url_match=k in known,manual_review_record=k in review_keys)
  if k not in cache and len(cache)<limit and time.monotonic()<deadline:
   try:
    final,text,links,structured,meta=fetch(b,u);ev=hints(b,text,structured)
    if b=='Banco de Chile' and (b,u) in ALTERNATIVES:
     for link in chile_detail_links(final,links):
      if ('Banco de Chile',urlkey(link)) not in known_seed and ('Banco de Chile',urlkey(link)) not in known and len(discovered)<100:
       discovered.setdefault(link,dict(bank=b,url=link,source=u,status='pendiente de revisión',decision='NO PUBLICAR'))
    cache[k]=dict(status='contenido para revisión' if len(text)>=200 else 'contenido insuficiente',final_url=final,sha256=hashlib.sha256(text.encode()).hexdigest(),text_excerpt=text[:1500],meta=meta,**ev)
   except Exception as e:
    msg=str(e)[:200] if isinstance(e,(SourceError,PermissionError)) else type(e).__name__;cache[k]=dict(status='consulta no completada',error=type(e).__name__,detail=msg,http=getattr(e,'code',None))
  row.update(cache.get(k,{'status':'pendiente de turno'}));out.append(row)
 return dict(original_records=len(seed['records']),original_candidates=seed.get('original_candidates',len(seed['discovered_candidates'])),total=len(records),unique_urls=len(counts),consulted=len(cache),approved=0,discovered_chile69=list(discovered.values()),hash_groups=hash_flags(out),records=out)

def main():
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['merge','audit']);p.add_argument('--output');p.add_argument('--limit',type=int,default=250);a=p.parse_args();reviewed=read(ROOT/'data/precision673_reviewed.json')+read(ROOT/'data/chile69_reviewed.json')
 if a.mode=='merge':
  reviewed+=read(ROOT/'data/direct696.json')
  base=ROOT/'site/ofertas.json';others=[]
  for f in ('itau_expansion.json','tenpo_59.json'):
   if (ROOT/'site'/f).exists():others+=read(ROOT/'site'/f)
  rows,decisions=merge(read(base),others,reviewed,day_now());write(base,rows)
  for d in decisions:print(d['name'],d['id'],d['decision'])
  print('Suplemento 6.7.3:',sum(d['decision']=='incorporado' for d in decisions))
 else:
  if not a.output:p.error('--output requerido')
  live=ROOT/'data/pendientes.json';result=audit(read(ROOT/'data/precision673_seed.json'),load_existing(ROOT),Fetcher(),max(0,min(a.limit,250)),reviewed,read(live) if live.exists() else []);write(a.output,result);print('Registros:',result['total'],'consultas:',result['consulted'],'aprobaciones automáticas: 0')
if __name__=='__main__':main()
