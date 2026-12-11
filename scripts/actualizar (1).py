#!/usr/bin/env python3
"""SaleGo: public-link discovery + conservative reviewed publication. Stdlib only."""
import argparse, datetime as dt, hashlib, json, re, sqlite3, time, urllib.request, urllib.parse, urllib.robotparser, urllib.error
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo
import multibanco as multi
import smart
ROOT=Path(__file__).resolve().parents[1]; DATA=ROOT/'data'; SITE=ROOT/'site'
UA='SaleGoBot/1.0'; MAX_BYTES=3_000_000
SOURCES={
 'BancoEstado':('https://nwm.bancoestado.cl/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/bieneeeneficios-que-te-vienen-bien---bancoestado-personas.html','nwm.bancoestado.cl'),
 'Santander':('https://banco.santander.cl/beneficios','banco.santander.cl'),
 'Bci':('https://www.bci.cl/beneficios/beneficios-del-mes','www.bci.cl')}
SOURCES.update(multi.SOURCES)
class HTML(HTMLParser):
 def __init__(self): super().__init__(convert_charrefs=True); self.links=[]; self.parts=[]; self.skip=0; self.tables=[]; self.table=None; self.row=None; self.cell=None; self.anchor=None; self.headings=[]; self.heading=None
 def handle_starttag(self,tag,attrs):
  if tag in ('script','style','noscript'): self.skip+=1
  if tag in ('h1','h2','h3') and not self.skip:self.heading=(tag,[])
  if tag=='table': self.table=[]
  if tag=='tr' and self.table is not None: self.row=[]
  if tag in ('td','th') and self.row is not None: self.cell={'text':[], 'links':[], 'alt':[], 'header':tag=='th'}
  if tag=='img' and self.cell is not None: self.cell['alt'].append(dict(attrs).get('alt',''))
  if tag=='a':
   href=dict(attrs).get('href')
   if href:
    self.links.append(href)
    if self.cell is not None:
     self.anchor=[href,[]]; self.cell['links'].append(self.anchor)
 def handle_endtag(self,tag):
  if tag in ('script','style','noscript'):self.skip=max(0,self.skip-1)
  if self.heading and tag==self.heading[0]:self.headings.append(self.heading);self.heading=None
  if tag=='a': self.anchor=None
  if tag in ('td','th') and self.cell is not None:
   self.row.append(self.cell); self.cell=None; self.anchor=None
  if tag=='tr' and self.row is not None:
   self.table.append(self.row); self.row=None
  if tag=='table' and self.table is not None:
   self.tables.append(self.table); self.table=None
 def handle_data(self,data):
  if not self.skip:
   self.parts.append(data)
   if self.heading is not None:self.heading[1].append(data)
   if self.cell is not None: self.cell['text'].append(data)
   if self.anchor is not None: self.anchor[1].append(data)
 def content(self):return ' '.join(' '.join(self.parts).split())
def digest(text):return hashlib.sha256(text.encode()).hexdigest()
def allowed(url,host):
 p=urllib.parse.urlsplit(url);return p.scheme=='https' and p.netloc==host
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
opener=urllib.request.build_opener(NoRedirect()); robots={}; last={}
def raw(url,host):
 if not allowed(url,host):raise ValueError('Dominio no autorizado')
 wait=max(2,(robots[host].crawl_delay(UA) or 0) if host in robots else 2)-(time.monotonic()-last.get(host,0));time.sleep(max(0,wait));last[host]=time.monotonic()
 with opener.open(urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'text/html,text/plain'}),timeout=20) as r:
  cap=12_000_000 if host=='www.machbank.cl' else MAX_BYTES
  b=r.read(cap+1)
  if len(b)>cap:raise ValueError('Respuesta demasiado grande')
  return b.decode(r.headers.get_content_charset() or 'utf-8',errors='replace')
def fetch(url,host):
 if host not in robots:
  rp=urllib.robotparser.RobotFileParser();rp.parse(raw('https://'+host+'/robots.txt',host).splitlines());robots[host]=rp
 if not robots[host].can_fetch(UA,url):raise PermissionError('robots.txt no autoriza consulta')
 h=HTML();h.feed(raw(url,host));return h
def discover(bank,base,links):
 if bank in multi.SOURCES:return multi.links(bank,base,links)
 host=SOURCES[bank][1]; out=set()
 for href in links:
  u=urllib.parse.urljoin(base,href);p=urllib.parse.urlsplit(u);u=urllib.parse.urlunsplit((p.scheme,p.netloc,p.path,'',''))
  if not allowed(u,host):continue
  path=p.path.lower()
  ok=(bank=='Santander' and '/beneficios/promociones/' in path) or (bank=='Bci' and '/beneficios/beneficios-bci/detalle/' in path) or (bank=='BancoEstado' and '/todosuma---bancoestado-personas/' in path and path.endswith('.html') and ('beneficios-bancoestado' in path or 'bieeeneficios-que-te-vienen-bien' in path or 'bieneeeneficios-que-te-vienen-bien' in path))
  if ok and u!=base:out.add(u)
 return sorted(out)

def norm(value): return ' '.join(value.split())
def celltext(cell): return norm(' '.join(cell['text']))
def fold(value):
 import unicodedata
 return ''.join(c for c in unicodedata.normalize('NFD',value.lower()) if not unicodedata.combining(c))
def bci_rows(page, day):
 """Extract only explicit percentage rows; never infer missing eligibility or dates."""
 import calendar
 base,host=SOURCES['Bci']; today=dt.date.fromisoformat(day)
 months='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
 # Require explicit month and year from the actual page, not from the clock alone.
 match=re.search(r'hasta\s+el\s+(\d{1,2})\s+de\s+('+'|'.join(months)+r')\s+de\s+(20\d{2})',fold(page.content()))
 if not match:return []
 end=dt.date(int(match[3]),months.index(match[2])+1,int(match[1]))
 if end<today:return []
 out={}
 for table in getattr(page,'tables',[]):
  if not table:continue
  header=[fold(celltext(c)) for c in table[0]]
  if len(header)!=5 or not any(k in header[0] for k in ('restaurante','comercio')) or not all(k in h for k,h in zip(('descuento','dia','condicion','vigencia'),header[1:])):continue
  restaurant='restaurante' in header[0]
  for row in table[1:]:
   if len(row)!=5:continue
   first,discount,days,terms,valid=map(celltext,row)
   m=re.fullmatch(r'(hasta\s+)?(\d{1,2})\s*%\s*(?:dcto\.?|descuento)?',fold(discount))
   if not m or not 0<int(m[2])<=100 or not terms:continue
   if not re.fullmatch(r'hasta\s+el\s+'+str(end.day)+r'\s+de\s+'+months[end.month-1]+r'(?:\s+de\s+'+str(end.year)+r')?',fold(valid)):continue
   d=fold(days); nums=[i for i,n in enumerate(['domingo','lunes','martes','miercoles','jueves','viernes','sabado']) if re.search(r'\b'+n+r'(?:s)?\b',d)]
   if 'todos los dias' in d:nums=list(range(7))
   if not nums:continue
   # Keep location and any additional text verbatim in conditions.
   links=row[0]['links']; url=base; name=''
   for href,txt in links:
    u=urllib.parse.urljoin(base,href)
    if allowed(u,host) and '/beneficios/beneficios-bci/detalle/' in urllib.parse.urlsplit(u).path:
     url=u; name=re.split(r':\s*conoce el beneficio',norm(' '.join(txt)),flags=re.I)[0];break
   if not name or fold(name)=='conoce el beneficio':
    name=next((re.sub(r'^logo\s+','',a,flags=re.I) for a in row[0]['alt'] if a.lower().startswith('logo ')), '')
   if not name:continue
   if 'credito' not in fold(terms) and 'debito' not in fold(terms):continue
   card='Crédito y débito' if 'credito' in fold(terms) and 'debito' in fold(terms) else ('Crédito' if 'credito' in fold(terms) else 'Débito')
   record={'name':name,'bank':'Bci','category':'Gastronomía' if restaurant else 'Otros','discount':('Hasta ' if m[1] else '')+m[2]+'%','card':card,'start':end.replace(day=1).isoformat(),'end':end.isoformat(),'days':nums,'terms':norm(first+' — '+terms+' — '+days+'. Consulta las condiciones oficiales.'),'url':url,'checked':day}
   key=digest(json.dumps({k:v for k,v in record.items() if k!='checked'},sort_keys=True,ensure_ascii=False));record['id']='bci-tabla-'+key[:20];record['row_hash']=key
   out[key]=record
 return list(out.values())

def connect(path):
 db=sqlite3.connect(path);db.row_factory=sqlite3.Row
 db.executescript('''CREATE TABLE IF NOT EXISTS pages(url TEXT PRIMARY KEY,bank TEXT NOT NULL,hash TEXT,checked TEXT,error TEXT); CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY,day TEXT,report TEXT); CREATE TABLE IF NOT EXISTS offers(id TEXT PRIMARY KEY,url TEXT,record TEXT,review_hash TEXT);''');return db
def write(path,obj):path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def sync(db,approved,day,fetcher=fetch,limit=12):
 report={'date':day,'sources':{},'pending':0,'published':0,'collector_version':'4.4'}; pending=[]; published=[]; table_rows=[]; detail_rows=[]; checked_urls=set(); smart.queue_init(db); all_approved=list(approved)
 row_approved={o.get('row_hash'):o for o in approved if o.get('row_hash')}; approved=[o for o in approved if not o.get('row_hash')]
 for bank,(base,host) in SOURCES.items():
  existing=[o['url'] for o in approved if o['bank']==bank]; links=[]; errors=[]; extracted=0; incomplete=0; blocked=False
  if bank in multi.SOURCES:existing += [o['url'] for o in row_approved.values() if o.get('bank')==bank and multi.detail(bank,o['url']) and o.get('end','')>=day]
  try:
   portal=fetcher(base,host);links=discover(bank,base,portal.links)
   if bank=='Bci':table_rows=bci_rows(portal,day)
  except Exception as e:
   errors.append('Portal: '+str(e))
   blocked=isinstance(e,PermissionError) or (isinstance(e,urllib.error.HTTPError) and e.code in (401,403,429))
  # Known detail seeds are used only through the same robots/HTTP checks.
  if bank in multi.SOURCES and not links and not blocked:links=multi.links(bank,base,[])
  if blocked:existing=[];links=[]
  # Rotate unreviewed links by oldest check, with reviewed offers checked first.
  # New links first, then rotate least recently attempted (including failures).
  cap=min(limit,smart.LIMITS.get(bank,6)) if bank in multi.SOURCES else limit
  queue=[u for u in links if u not in existing]
  urls=list(dict.fromkeys(existing+sorted(queue,key=lambda u:smart.priority(db,u))[:cap]))
  good=0
  for u in urls:
   smart.mark_attempt(db,u,bank)
   try:
    h=fetcher(u,host); text=h.content()
    if len(text)<200:raise ValueError('Contenido insuficiente o dinámico')
    checked_urls.add(u);sha=digest(text);db.execute('INSERT OR REPLACE INTO pages VALUES(?,?,?,?,NULL)',(u,bank,sha,day));good+=1
    matches=[o for o in approved if o['url']==u and o.get('review_hash')==sha]
    if bank in multi.SOURCES:
     rec,reason=multi.extract(bank,u,h,day)
     if rec and smart.valid_record(rec,bank,day,multi.detail):detail_rows.append(rec);extracted+=1
     else:
      incomplete+=1
      if not matches:pending.append({'bank':bank,'url':u,'hash':sha,'date':day,'preview':text[:350],'reason':reason or 'Ficha no supera validación adicional'})
    elif not matches:pending.append({'bank':bank,'url':u,'hash':sha,'date':day,'preview':text[:350]})
   except Exception as e:
    errors.append(u+': '+str(e));db.execute('INSERT INTO pages(url,bank,checked,error) VALUES(?,?,?,?) ON CONFLICT(url) DO UPDATE SET checked=excluded.checked,error=excluded.error',(u,bank,day,str(e)))
    if isinstance(e,PermissionError) or (isinstance(e,urllib.error.HTTPError) and e.code in (401,403,429)):break
  report['sources'][bank]={'discovered':len(links),'checked_ok':good,'errors':errors,'planned_details':len(urls),'new_budget':cap}
  if bank in multi.SOURCES:report['sources'][bank].update(detail_candidates=extracted,detail_incomplete=incomplete,detail_approved=0)
 db.execute('DELETE FROM offers')
 for original in approved:
  o=dict(original);review=o.pop('review_hash',None);r=db.execute('SELECT * FROM pages WHERE url=?',(o['url'],)).fetchone()
  db.execute('INSERT INTO offers VALUES(?,?,?,?)',(o['id'],o['url'],json.dumps(o,ensure_ascii=False),review))
  if o['end']<day:continue
  if o['bank'] in multi.SOURCES:continue # New banks use explicit structured approval only.
  if review:
   if not r or r['error'] or r['hash']!=review or r['checked']!=day:continue
   o['checked']=day
  else:
   # Seed offers are historical/manual, never falsely marked as checked by the bot.
   if r and r['hash'] and not r['error']:continue
   if (dt.date.fromisoformat(day)-dt.date.fromisoformat(o['checked'])).days>3:continue
  published.append(o)
 for record in table_rows:
  key=record['row_hash']
  if key in row_approved:
   clean=dict(record);clean.pop('row_hash');published.append(clean)
   db.execute('INSERT OR REPLACE INTO offers VALUES(?,?,?,?)',(clean['id'],clean['url'],json.dumps(clean,ensure_ascii=False),key))
  else:pending.append({'bank':'Bci','url':record['url'],'date':day,'hash':key,'type':'bci_table','record':record})
 # Same review gate as Bci: publish only a freshly read, unchanged record.
 for record in {r['row_hash']:r for r in detail_rows}.values():
  key=record['row_hash']; bank=record['bank']
  if key in row_approved:
   clean=dict(record);clean.pop('row_hash');published.append(clean)
   db.execute('INSERT OR REPLACE INTO offers VALUES(?,?,?,?)',(clean['id'],clean['url'],json.dumps(clean,ensure_ascii=False),key))
   report['sources'][bank]['detail_approved']+=1
  else:pending.append({'bank':bank,'url':record['url'],'date':day,'hash':key,'type':'bank_detail','record':record})
 report['sources']['Bci']['table_candidates']=len(table_rows)
 report['sources']['Bci']['table_approved']=sum(r['row_hash'] in row_approved for r in table_rows)
 pending,retained=smart.retain_pending(db,pending,checked_urls,all_approved,day)
 report['retained_pending']=retained
 for bank,(_,host) in SOURCES.items():
  stats=getattr(fetcher,'stats',{}).get(host,{})
  extra=dict(http_ok=stats.get('http_ok',0),browser_attempts=stats.get('browser_attempts',0),browser_ok=stats.get('browser_ok',0),browser_errors=stats.get('browser_errors',[]),browser_enabled=host in getattr(fetcher,'auth',{}))
  report['sources'][bank]['monitor']=smart.health(report['sources'][bank],bank,extra)
 report['pending']=len(pending);report['published']=len(published);db.execute('INSERT INTO runs(day,report) VALUES(?,?)',(day,json.dumps(report,ensure_ascii=False)));db.commit();return published,pending,report
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--limit',type=int,default=18);args=p.parse_args();day=dt.datetime.now(ZoneInfo('America/Santiago')).date().isoformat();approved=json.loads((DATA/'aprobadas.json').read_text());db=connect(DATA/'radar.sqlite3');import sys; fetcher=smart.SmartFetcher(sys.modules[__name__]); smart.queue_init(db); smart.seed_pending(db,DATA/'pendientes.json',day); offers,pending,report=sync(db,approved,day,fetcher=fetcher,limit=max(0,min(30,args.limit)));write(SITE/'ofertas.json',offers);write(DATA/'pendientes.json',pending);write(SITE/'estado.json',report);print(json.dumps(report,ensure_ascii=False,indent=2));db.close()
