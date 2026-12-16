"""Smart Collector 5.0. Emit a private review snapshot on stdout, never a catalog."""
import argparse
import hashlib
import json
import re
import subprocess
import time
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urldefrag
from urllib.request import Request
from urllib.robotparser import RobotFileParser
from pathlib import Path

from precision673 import ROOT, UA, Fetcher, bounded_read, day_now, read
from integrity68 import urlkey

ROUTES = {
    'Santander': ('https://banco.santander.cl/beneficios',),
    'Scotiabank': ('https://www.scotiabankchile.cl/planes-cuenta-corriente/',
                   'https://www.scotiabankchile.cl/beneficios/',
                   'https://www.scotiarewards.cl/scclubfront/categoria/',
                   'https://cdn.aglty.io/scotiabank-chile/pdf-beneficios/'),
    'Banco Falabella': ('https://www.bancofalabella.cl/descuentos',),
    'BancoEstado': ('https://nwm.bancoestado.cl/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/',),
}
DATE = re.compile(r'\b(?:20\d\d-\d\d-\d\d|\d{1,2}[/.-]\d{1,2}[/.-]20\d\d|\d{1,2} de \w+ (?:de )?20\d\d)\b',re.I)


def allowed(bank,url):
    try:
        urlkey(url)
        u=urlsplit(url)
        if '%' in u.path or '..' in u.path or u.fragment or (u.query and not
                ((bank=='Santander' and re.fullmatch('slug=[a-z0-9-]+',u.query)) or
                 (u.netloc=='www.scotiarewards.cl' and re.fullmatch('beneficio=[A-Za-z0-9_-]+',u.query)))):
            return False
        base=url.split('?')[0]
        return any(base==p.rstrip('/') or base.startswith(p.rstrip('/')+'/') for p in ROUTES[bank])
    except (KeyError,ValueError):
        return False


def seeds(records):
    result={bank:set() for bank in ROUTES}
    for r in records:
        if r['bank'] not in ROUTES:
            continue
        for s in r['sources']:
            url=urldefrag(s['url']).url
            if allowed(r['bank'],url):
                result[r['bank']].add(url)
    for bank in ('Santander','Banco Falabella'):
        result[bank].add(ROUTES[bank][0])
    return result


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=set()
        self.parts=[]
        self.skip=False

    def handle_starttag(self,tag,attrs):
        if tag in ('script','style'):
            self.skip=True
        if tag=='a' and len(self.links)<500:
            self.links.add(dict(attrs).get('href') or '')

    def handle_endtag(self,tag):
        if tag in ('script','style'):
            self.skip=False

    def handle_data(self,data):
        if not self.skip:
            self.parts.append(data)


class PublicReader:
    """No redirects, credentials, rendering, cookies or fallback on access errors."""
    def __init__(self):
        self.client=Fetcher().opener
        self.rules={}
        self.stopped=set()

    def get(self,url,limit,types):
        with self.client.open(Request(url,headers={'User-Agent':UA}),timeout=12) as response:
            if response.status!=200 or response.headers.get_content_type() not in types:
                raise ValueError('Respuesta no admitida')
            return bounded_read(response,limit)

    def __call__(self,bank,url):
        if not allowed(bank,url):
            raise PermissionError('Fuera del conector')
        host=urlsplit(url).netloc
        if host in self.stopped:
            raise PermissionError('Origen suspendido')
        try:
            if host not in self.rules:
                raw=self.get('https://'+host+'/robots.txt',512000,{'text/plain'}).decode('utf8')
                if not re.search(r'(?im)^\s*user-agent\s*:',raw):
                    raise PermissionError('Reglas no interpretables')
                rules=RobotFileParser()
                rules.parse(raw.splitlines())
                self.rules[host]=rules
            rules=self.rules[host]
            rate=rules.request_rate(UA)
            delay=max(2,rules.crawl_delay(UA) or 0,rate.seconds/rate.requests if rate and rate.requests else 0)
            if not rules.can_fetch(UA,url) or delay>30:
                raise PermissionError('Acceso restringido')
            time.sleep(delay)
            return self.get(url,6000000,{'application/pdf','text/html','application/xhtml+xml'})
        except Exception:
            self.stopped.add(host)
            raise


ROLES={'purchase':r'compr[a-z]*','enrollment':r'inscri\w*','contract':r'contrata\w*',
       'redemption':r'canj\w*','stay':r'estad[ií]a\w*','cashback':r'cashback|abono\w*|devoluci[oó]n'}


def date_roles(text):
    # Never infer the purpose of an ambiguous date from another sentence.
    roles={}
    for sentence in re.split(r'[;!?]|(?<!\d)\.\s+|(?<=\d)\.\s+',text):
        dates=DATE.findall(sentence)
        if not dates:
            continue
        matches=[kind for kind,pattern in ROLES.items() if re.search(r'\b('+pattern+r')\b',sentence,re.I)]
        key=matches[0] if len(matches)==1 else 'unclassified'
        roles.setdefault(key,set()).update(dates)
    return {k:sorted(v)[:100] for k,v in roles.items()}


def inspect_document(bank,url,data):
    if not allowed(bank,url) or not data or len(data)>6000000:
        raise ValueError('Documento inválido')
    pdf=data.startswith(b'%PDF-')
    links=set()
    if pdf:
        try:
            result=subprocess.run(['pdftotext','-f','1','-l','60','-','-'],input=data,
                capture_output=True,timeout=10,check=True)
            text=result.stdout.decode('utf8')
        except (OSError,subprocess.SubprocessError,UnicodeError):
            text=''
    else:
        if urlsplit(url).path.lower().endswith('.pdf'):
            raise ValueError('PDF no disponible')
        page=Page()
        page.feed(data.decode('utf8',errors='replace'))
        text=' '.join(page.parts)
        for href in page.links:
            dest=urldefrag(urljoin(url,href)).url
            if dest!=url and allowed(bank,dest):
                links.add(dest)
    text=' '.join(text.split())
    clauses=[s[:450] for s in re.split(r'(?<=[.!?])\s+',text)
             if re.search('tope|exclu|cupón|vigenc|hasta|válid|tarjeta|%',s,re.I)]
    return dict(bank=bank,url=url,kind='PDF' if pdf else 'ficha',sha256=hashlib.sha256(data).hexdigest(),
                text_hash=hashlib.sha256(text.encode()).hexdigest(),dates=sorted(set(DATE.findall(text)))[:100],
                clauses=clauses[:30],links=sorted(links)[:80],date_roles=date_roles(text),
                status='pending',incomplete=not clauses or not DATE.search(text))


def collect(targets,previous,reader,pending=()):
    snapshots=dict(previous)
    queue=list(pending)
    for bank,url in targets:
        if not allowed(bank,url):
            raise PermissionError('Origen no autorizado')
        try:
            doc=inspect_document(bank,url,reader(bank,url))
        except (OSError,ValueError,TimeoutError):
            queue.append(dict(bank=bank,url=url,status='pending',reason='acceso o lectura pendiente'))
            continue
        old=previous.get(url)
        snapshots[url]=doc
        if not old:
            reason='nueva fuente'
        elif old['dates']!=doc['dates'] or old.get('date_roles')!=doc['date_roles']:
            reason='vigencia o posible renovación'
        elif old['text_hash']!=doc['text_hash']:
            reason='cambio de condiciones'
        elif old['sha256']!=doc['sha256']:
            reason='cambio de documento'
        elif doc['incomplete']:
            reason='extracción incompleta'
        else:
            continue
        queue.append(dict(bank=bank,url=url,status='pending',reason=reason))
        for link in set(doc['links'])-set((old or {}).get('links',[])):
            if link not in snapshots:
                queue.append(dict(bank=bank,url=link,status='pending',reason='posible campaña nueva'))
    distinct={(q['url'],q['reason']):q for q in queue}
    return dict(day=str(day_now()),documents=snapshots,queue=list(distinct.values()))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--previous',type=Path)
    parser.add_argument('--bank',choices=ROUTES)
    parser.add_argument('--fetch',action='store_true',help='Consulta HTTP estática solo con acceso autorizado')
    parser.add_argument('--offset',type=int,default=0)
    args=parser.parse_args()
    index=seeds(read(ROOT/'docs/control-center/RESEARCH.json')['records'])
    targets=[(b,u) for b in index if not args.bank or args.bank==b for u in sorted(index[b])]
    if args.fetch:
        previous=read(args.previous) if args.previous else {}
        start=max(0,args.offset)
        output=collect(targets[start:start+24],previous.get('documents',{}),PublicReader(),previous.get('queue',[]))
    else:
        output=[dict(bank=b,url=u,status='pending') for b,u in targets]
    print(json.dumps(output,ensure_ascii=False,indent=2))
