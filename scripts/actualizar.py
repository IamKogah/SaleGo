#!/usr/bin/env python3
"""SaleGo: public-link discovery + conservative reviewed publication. Stdlib only."""
import argparse, datetime as dt, hashlib, json, re, sqlite3, time, urllib.request, urllib.parse, urllib.robotparser
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]; DATA=ROOT/'data'; SITE=ROOT/'site'
UA='SaleGoBot/1.0'; MAX_BYTES=3_000_000
SOURCES={
 'BancoEstado':('https://nwm.bancoestado.cl/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/bieneeeneficios-que-te-vienen-bien---bancoestado-personas.html','nwm.bancoestado.cl'),
 'Santander':('https://banco.santander.cl/beneficios','banco.santander.cl'),
 'Bci':('https://www.bci.cl/beneficios/beneficios-del-mes','www.bci.cl')}
class HTML(HTMLParser):
 def __init__(self): super().__init__(convert_charrefs=True); self.links=[]; self.parts=[]; self.skip=0
 def handle_starttag(self,tag,attrs):
  if tag in ('script','style','noscript'): self.skip+=1
  if tag=='a':
   href=dict(attrs).get('href')
   if href:self.links.append(href)
 def handle_endtag(self,tag):
  if tag in ('script','style','noscript'):self.skip=max(0,self.skip-1)
 def handle_data(self,data):
  if not self.skip:self.parts.append(data)
 def content(self):return ' '.join(' '.join(self.parts).split())
def digest(text):return hashlib.sha256(text.encode()).hexdigest()
def allowed(url,host):
 p=urllib.parse.urlsplit(url);return p.scheme=='https' and p.netloc==host
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
opener=urllib.request.build_opener(NoRedirect()); robots={}; last={}
def raw(url,host):
 if not allowed(url,host):raise ValueError('Dominio no autorizado')
 wait=2-(time.monotonic()-last.get(host,0));time.sleep(max(0,wait));last[host]=time.monotonic()
 with opener.open(urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'text/html,text/plain'}),timeout=20) as r:
  b=r.read(MAX_BYTES+1)
  if len(b)>MAX_BYTES:raise ValueError('Respuesta demasiado grande')
  return b.decode(r.headers.get_content_charset() or 'utf-8',errors='replace')
def fetch(url,host):
 if host not in robots:
  rp=urllib.robotparser.RobotFileParser();rp.parse(raw('https://'+host+'/robots.txt',host).splitlines());robots[host]=rp
 if not robots[host].can_fetch(UA,url):raise PermissionError('robots.txt no autoriza consulta')
 h=HTML();h.feed(raw(url,host));return h
def discover(bank,base,links):
 host=SOURCES[bank][1]; out=set()
 for href in links:
  u=urllib.parse.urljoin(base,href);p=urllib.parse.urlsplit(u);u=urllib.parse.urlunsplit((p.scheme,p.netloc,p.path,'',''))
  if not allowed(u,host):continue
  path=p.path.lower()
  ok=(bank=='Santander' and '/beneficios/promociones/' in path) or (bank=='Bci' and '/beneficios/beneficios-bci/detalle/' in path) or (bank=='BancoEstado' and '/todosuma---bancoestado-personas/' in path and path.endswith('.html') and ('beneficios-bancoestado' in path or 'bieeeneficios-que-te-vienen-bien' in path or 'bieneeeneficios-que-te-vienen-bien' in path))
  if ok and u!=base:out.add(u)
 return sorted(out)
def connect(path):
 db=sqlite3.connect(path);db.row_factory=sqlite3.Row
 db.executescript('''CREATE TABLE IF NOT EXISTS pages(url TEXT PRIMARY KEY,bank TEXT NOT NULL,hash TEXT,checked TEXT,error TEXT); CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY,day TEXT,report TEXT); CREATE TABLE IF NOT EXISTS offers(id TEXT PRIMARY KEY,url TEXT,record TEXT,review_hash TEXT);''');return db
def write(path,obj):path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def sync(db,approved,day,fetcher=fetch,limit=12):
 report={'date':day,'sources':{},'pending':0,'published':0}; pending=[]; published=[]
 for bank,(base,host) in SOURCES.items():
  existing=[o['url'] for o in approved if o['bank']==bank]; links=[]; errors=[]
  try:links=discover(bank,base,fetcher(base,host).links)
  except Exception as e:errors.append('Portal: '+str(e))
  # Rotate unreviewed links by oldest check, with reviewed offers checked first.
  def priority(u):
   r=db.execute('SELECT checked FROM pages WHERE url=?',(u,)).fetchone();return (r[0] if r else '',u)
  urls=list(dict.fromkeys(existing+sorted(links,key=priority)[:limit]))
  good=0
  for u in urls:
   try:
    h=fetcher(u,host); text=h.content()
    if len(text)<200:raise ValueError('Contenido insuficiente o dinámico')
    sha=digest(text);db.execute('INSERT OR REPLACE INTO pages VALUES(?,?,?,?,NULL)',(u,bank,sha,day));good+=1
    matches=[o for o in approved if o['url']==u and o.get('review_hash')==sha]
    if not matches:pending.append({'bank':bank,'url':u,'hash':sha,'date':day,'preview':text[:350]})
   except Exception as e:
    errors.append(u+': '+str(e));db.execute('INSERT INTO pages(url,bank,checked,error) VALUES(?,?,?,?) ON CONFLICT(url) DO UPDATE SET checked=excluded.checked,error=excluded.error',(u,bank,day,str(e)))
  report['sources'][bank]={'discovered':len(links),'checked_ok':good,'errors':errors}
 db.execute('DELETE FROM offers')
 for original in approved:
  o=dict(original);review=o.pop('review_hash',None);r=db.execute('SELECT * FROM pages WHERE url=?',(o['url'],)).fetchone()
  db.execute('INSERT INTO offers VALUES(?,?,?,?)',(o['id'],o['url'],json.dumps(o,ensure_ascii=False),review))
  if o['end']<day:continue
  if review:
   if not r or r['error'] or r['hash']!=review or r['checked']!=day:continue
   o['checked']=day
  else:
   # Seed offers are historical/manual, never falsely marked as checked by the bot.
   if r and r['hash'] and not r['error']:continue
   if (dt.date.fromisoformat(day)-dt.date.fromisoformat(o['checked'])).days>3:continue
  published.append(o)
 report['pending']=len(pending);report['published']=len(published);db.execute('INSERT INTO runs(day,report) VALUES(?,?)',(day,json.dumps(report,ensure_ascii=False)));db.commit();return published,pending,report
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--limit',type=int,default=12);args=p.parse_args();day=dt.datetime.now(ZoneInfo('America/Santiago')).date().isoformat();approved=json.loads((DATA/'aprobadas.json').read_text());db=connect(DATA/'radar.sqlite3');offers,pending,report=sync(db,approved,day,limit=max(0,min(30,args.limit)));write(SITE/'ofertas.json',offers);write(DATA/'pendientes.json',pending);write(SITE/'estado.json',report);print(json.dumps(report,ensure_ascii=False,indent=2))
