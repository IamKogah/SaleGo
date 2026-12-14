"""Smart Collector 4.4: bounded optional browser, queue and diagnostics."""
import datetime as dt
import json, os, re, time, urllib.parse, urllib.error
from collections import defaultdict

BLOCK={401,403,429}
LIMITS={'Itaú':18,'Tenpo':12,'MACHBANK':10}
MAX_RENDER=12_000_000

def authorization(raw, hosts):
    if not raw: return {}
    obj=json.loads(raw)
    if not isinstance(obj,dict): raise ValueError('Autorización: se requiere objeto JSON')
    for host, rule in obj.items():
        if host not in hosts or not isinstance(rule,dict) or not isinstance(rule.get('reference'),str) or not rule['reference'].strip():
            raise ValueError('Autorización: dominio desconocido o falta referencia')
        paths=rule.get('paths')
        if not isinstance(paths,list) or not paths or any(not isinstance(p,str) or not p.startswith('/') or p=='/' or '?' in p or '#' in p or '//' in p or '%' in p or '..' in p for p in paths):
            raise ValueError('Autorización: especifica rutas públicas concretas, no /')
    return obj

def permitted(u,host,rule):
    p=urllib.parse.urlsplit(u)
    path=urllib.parse.unquote(p.path)
    return p.scheme=='https' and p.netloc==host and '%' not in path and '..' not in path.split('/') and any(path==x.rstrip('/') or path.startswith(x.rstrip('/')+'/') for x in rule['paths'])

def challenge(text):
    t=text.lower()
    return any(x in t for x in ('verify you are human','checking your browser','just a moment...','access denied','verifica que eres humano','captcha required','request blocked','acceso denegado'))

def blocked(e):
    return isinstance(e,PermissionError) or isinstance(e,urllib.error.HTTPError) and e.code in BLOCK

class SmartFetcher:
    def __init__(self,core,auth=None,renderer=None):
        self.core=core;self.auth=authorization(auth if auth is not None else os.environ.get('SALEGO_BROWSER_AUTHORIZATION',''),{h for _,h in core.SOURCES.values()})
        self.renderer=renderer or self.render;self.stats=defaultdict(lambda:dict(http_ok=0,browser_attempts=0,browser_ok=0,browser_errors=[],browser_enabled=False));self.stopped=set();self.browser_count=0
    def __call__(self,u,host):
        if host in self.stopped:raise PermissionError('Fuente detenida por restricción de acceso')
        try:
            page=self.core.fetch(u,host)
            if challenge(page.content()):raise PermissionError('Página de bloqueo o verificación humana')
        except Exception as e:
            if blocked(e):self.stopped.add(host)
            raise
        s=self.stats[host];s['http_ok']+=1;s['browser_enabled']=host in self.auth
        rule=self.auth.get(host)
        bank=next(k for k,(base,h) in self.core.SOURCES.items() if h==host)
        base=self.core.SOURCES[bank][0]
        portal_links=any(self.core.multi.detail(bank,urllib.parse.urljoin(u,h)) for h in page.links) if bank in self.core.multi.SOURCES else bool(self.core.discover(bank,base,page.links))
        insufficient=len(page.content())<200 or (u==base and not portal_links) or (u!=base and bank in self.core.multi.SOURCES and not page.headings)
        if not rule or not permitted(u,host,rule) or not insufficient or self.browser_count>=12 or s['browser_attempts']>=4:return page
        self.browser_count+=1;s['browser_attempts']+=1
        try:
            rendered=self.renderer(u,host,rule)
            if challenge(rendered.content()):raise PermissionError('Navegador recibió página de bloqueo')
            if len(rendered.content())<200 and not rendered.links:raise ValueError('DOM sin contenido suficiente')
            s['browser_ok']+=1;return rendered
        except Exception as e:
            s['browser_errors'].append(str(e)[:300])
            if blocked(e):self.stopped.add(host);raise
            return page
    def render(self,u,host,rule,*,executable_path=None,transport=None):
        from playwright.sync_api import sync_playwright
        # fetch() has already loaded robots.txt; if absent, fail closed.
        robots=self.core.robots.get(host)
        if not robots or not robots.can_fetch(self.core.UA,u):raise PermissionError('robots.txt no autoriza navegador')
        flags={'denied':False,'n':0}
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,**({"executable_path":executable_path} if executable_path else {}))
            try:
                ctx=browser.new_context(user_agent=self.core.UA,service_workers='block',accept_downloads=False)
                def route_handler(route):
                    req=route.request
                    if flags['denied'] or flags['n']>=24 or req.method!='GET' or req.resource_type not in ('document','script','stylesheet','xhr','fetch') or not permitted(req.url,host,rule) or not robots.can_fetch(self.core.UA,req.url):
                        route.abort();return
                    flags['n']+=1
                    try:
                        # Same rate limit as HTTP. Never follow redirects or retry forbidden responses.
                        delay=max(2,robots.crawl_delay(self.core.UA) or 0)
                        rr=robots.request_rate(self.core.UA)
                        if rr and rr.requests:delay=max(delay,rr.seconds/rr.requests)
                        if delay>30:flags['denied']=True;route.abort();return
                        time.sleep(max(0,delay-(time.monotonic()-self.core.last.get(host,0))));self.core.last[host]=time.monotonic()
                        res=transport(route) if transport else route.fetch(max_redirects=0,timeout=8000)
                        if transport is not None and res is None:return # fixture already fulfilled locally
                        if res.status in BLOCK:flags['denied']=True;route.abort();return
                        if not 200<=res.status<300 or len(res.body())>MAX_RENDER:route.abort();return
                        route.fulfill(response=res)
                    except Exception:route.abort()
                ctx.route('**/*',route_handler)
                ctx.route_web_socket('**/*',lambda ws:ws.close())
                tab=ctx.new_page()
                try:
                    tab.goto(u,wait_until='domcontentloaded',timeout=35000)
                    tab.wait_for_timeout(1200)
                except Exception:
                    if flags['denied']:raise PermissionError('HTTP 401/403/429 en navegador')
                    raise
                if flags['denied']:raise PermissionError('HTTP 401/403/429 en navegador')
                if not permitted(tab.url,host,rule):raise PermissionError('Navegación fuera de rutas autorizadas')
                html=tab.content()
                if len(html.encode())>MAX_RENDER:raise ValueError('DOM demasiado grande')
                page=self.core.HTML();page.feed(html);return page
            finally:browser.close()

def queue_init(db):
    db.execute('CREATE TABLE IF NOT EXISTS smart_queue(url TEXT PRIMARY KEY,bank TEXT NOT NULL,attempt INTEGER NOT NULL DEFAULT 0)')
    db.execute('CREATE TABLE IF NOT EXISTS smart_pending(hash TEXT PRIMARY KEY,url TEXT,bank TEXT,record TEXT)')

def priority(db,u):
    row=db.execute('SELECT attempt FROM smart_queue WHERE url=?',(u,)).fetchone()
    if row:return (1,row[0],u)
    old=db.execute('SELECT checked FROM pages WHERE url=?',(u,)).fetchone()
    return (0,old[0] if old else '',u)

def mark_attempt(db,u,bank):
    n=db.execute('SELECT COALESCE(MAX(attempt),0)+1 FROM smart_queue').fetchone()[0]
    db.execute('INSERT OR REPLACE INTO smart_queue VALUES(?,?,?)',(u,bank,n))

def retain_pending(db,pending,checked_urls,approved,day):
    """Retain only structured, unexpired unvisited details for at most 7 days. Never publish cache."""
    approved_hash={x.get('row_hash') for x in approved}
    fresh={x['hash']:x for x in pending if x.get('hash') and x.get('type')=='bank_detail'}
    out=list(pending); retained=0
    for row in db.execute('SELECT record FROM smart_pending').fetchall():
        x=json.loads(row[0]);r=x.get('record',{});h=x.get('hash')
        if h in fresh or h in approved_hash or x.get('url') in checked_urls:continue
        try:age=(dt.date.fromisoformat(day)-dt.date.fromisoformat(x['date'])).days
        except (KeyError,ValueError,TypeError):continue
        if not 0<=age<=7 or r.get('end','')<day:continue
        x['stale']=True;x['reason']='Captura anterior sin revalidar en esta ejecución; la publicación requiere lectura nueva.';out.append(x);retained+=1
    db.execute('DELETE FROM smart_pending')
    for x in out:
        if x.get('type')=='bank_detail':db.execute('INSERT OR REPLACE INTO smart_pending VALUES(?,?,?,?)',(x['hash'],x['url'],x['bank'],json.dumps(x,ensure_ascii=False)))
    return out,retained

def valid_record(record,bank,day,detail):
    try:
        if not detail(bank,record['url']) or record['bank']!=bank:return False
        a,b=map(dt.date.fromisoformat,(record['start'],record['end']))
        if not a<=b or b<dt.date.fromisoformat(day):return False
        if not re.fullmatch(r'(?:Hasta )?(?:[1-9]|[1-9]\d|100)%',record['discount']):return False
        days=record['days']
        exact=record.get('dates',[])
        if not isinstance(exact,list) or any(not a<=dt.date.fromisoformat(x)<=b or (dt.date.fromisoformat(x).weekday()+1)%7 not in days for x in exact):return False
        return bool(days) and all(type(d)==int and 0<=d<=6 for d in days) and len(days)==len(set(days)) and all(isinstance(record.get(k),str) and record[k].strip() for k in ('name','card','terms','source_hash','row_hash','id'))
    except (KeyError,TypeError,ValueError):return False

def health(info,bank,extra):
    errors=info.get('errors',[]);brows=extra.get('browser_errors',[]);all_errors=' '.join(errors+brows).lower()
    status='operativo' if info.get('table_candidates',0)+info.get('detail_candidates',0)>0 else 'sin_fichas'
    if any(t in all_errors for t in ('403','401','429','robots.txt','restricción de acceso','verificación humana','bloqueo')):status='acceso_restringido'
    elif errors or brows:status='parcial' if info.get('checked_ok',0) else 'error'
    return dict(status=status,**extra)


def seed_pending(db,path,day):
    # One-time migration from existing candidates, not a source of truth for publication.
    if db.execute('SELECT 1 FROM smart_pending LIMIT 1').fetchone() or not path.exists():return
    try:items=json.loads(path.read_text())
    except (OSError,ValueError):return
    if not isinstance(items,list):return
    for x in items:
        if isinstance(x,dict) and x.get('type')=='bank_detail' and isinstance(x.get('record'),dict) and all(isinstance(x.get(k),str) for k in ('hash','url','bank','date')):
            db.execute('INSERT OR IGNORE INTO smart_pending VALUES(?,?,?,?)',(x['hash'],x['url'],x['bank'],json.dumps(x,ensure_ascii=False)))
