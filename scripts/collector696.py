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
        if tag in ('article','section','p','li','tr','br','div','h1','h2','h3','h4'):
            self.parts.append('\n')
        if tag in ('script','style'):
            self.skip=True
        if tag=='a' and len(self.links)<500:
            self.links.add(dict(attrs).get('href') or '')

    def handle_endtag(self,tag):
        if tag in ('article','section','p','li','tr','div','h1','h2','h3','h4'):
            self.parts.append('\n')
        if tag in ('script','style'):
            self.skip=False

    def handle_data(self,data):
        if not self.skip:
            self.parts.append(' '.join(data.split()))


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
                if ('<' in raw or not re.search(r'(?im)^\s*user-agent\s*:\s*[^#\s]+',raw)
                        or any(':' not in line.split('#')[0] for line in raw.splitlines()
                               if line.split('#')[0].strip())):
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
    for sentence in re.split(r'[;!?\n]|\.\s+',text):
        dates=DATE.findall(sentence)
        if not dates:
            continue
        matches=[kind for kind,pattern in ROLES.items() if re.search(r'\b('+pattern+r')\b',sentence,re.I)]
        key=matches[0] if len(matches)==1 else 'unclassified'
        if re.search(r'no aplica|excepto|exclu|bloquead',sentence,re.I):
            key='exclusion'
        roles.setdefault(key,set()).update(dates)
    return {k:sorted(v)[:100] for k,v in roles.items()}


RATE=re.compile(r'(?<![\d.,])\d{1,3}(?:[.,]\d+)?\s*%|(?:descuento|rebaja)\s*(?:de\s*)?\$\s*[\d.]+|\$\s*[\d.]+\s+(?:de descuento|por litro)',re.I)
CAP=re.compile(r'\b(?:sin tope|tope\b[^;\n]{0,65}?(?:\$\s*[\d.]+|[\d.]+\s*(?:CLP|pesos|litros|UF))|máximo\s*\$\s*[\d.]+)',re.I)


def fragments(text):
    # Each block is independent. Never inherit a headline or a sibling's dates.
    for line in text.splitlines():
        line=' '.join(line.split())
        if not line:
            continue
        yield dict(text=line[:450],hash=hashlib.sha256(line.encode()).hexdigest(),
                   rates=RATE.findall(line)[:20],caps=CAP.findall(line)[:20],
                   date_roles=date_roles(line))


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
    text='\n'.join(' '.join(line.split()) for line in text.splitlines() if line.strip())
    blocks=[]
    for block in fragments(text):
        if block['rates'] or block['caps'] or block['date_roles'] or re.search(
                r'exclu|tarjeta|cupón|vigenc|canal|no aplica|acumulable',block['text'],re.I):
            blocks.append(block)
            if len(blocks)>80:
                break
    clauses=[s[:450] for s in re.split(r'\n|(?<=[.!?])\s+',text)
             if re.search('tope|exclu|cupón|vigenc|hasta|válid|tarjeta|%',s,re.I)]
    return dict(bank=bank,url=url,kind='PDF' if pdf else 'ficha',sha256=hashlib.sha256(data).hexdigest(),
                text_hash=hashlib.sha256(text.encode()).hexdigest(),dates=sorted(set(DATE.findall(text)))[:100],
                clauses=clauses[:30],links=sorted(links)[:80],date_roles=date_roles(text),
                status='pending',blocks=blocks[:80],has_text=bool(text),
                incomplete=len(blocks)>80 or not any(
                    b['rates'] and 'purchase' in b['date_roles'] for b in blocks))


def changes(old,doc):
    if not old:
        return ['nueva fuente']
    if old['sha256']==doc['sha256']:
        return []
    reasons=[]
    for field,label in [('rates','descuento'),('caps','tope')]:
        def values(item):
            return [v for block in item.get('blocks',[]) for v in block[field]]
        if values(old)!=values(doc):
            reasons.append(label)
    if old['dates']!=doc['dates'] or old.get('date_roles')!=doc['date_roles']:
        reasons.append('vigencia o posible renovación')
    if old['text_hash']!=doc['text_hash']:
        reasons.append('cambio de condiciones')
    return reasons or ['cambio de documento']


def review_id(bank,url,version):
    return hashlib.sha256(json.dumps([bank,url,version]).encode()).hexdigest()


def review_queue(rows,resolve=()):
    items={}
    for row in rows:
        if row['status'] not in ('pending','resolved') or not allowed(row['bank'],row['url']):
            raise ValueError('Revisión inválida')
        key=row.get('id') or review_id(row['bank'],row['url'],row['reason'])
        if key not in items or row['status']=='resolved':
            items[key]=dict(row,id=key)
    for key in resolve:
        if key not in items:
            raise ValueError('Revisión desconocida')
        items[key].update(status='resolved',resolved_on=str(day_now()))
    return list(items.values())


def collect(targets,previous,reader,pending=()):
    snapshots=dict(previous)
    queue=list(pending)
    metrics=dict(consulted=0,blocked=0,with_text=0,incomplete=0,changed=0,discovered=0)
    targets=list(dict.fromkeys(targets))
    known=set(previous)|{url for _,url in targets}|{q['url'] for q in queue}
    for bank,url in targets:
        if not allowed(bank,url):
            raise PermissionError('Origen no autorizado')
        metrics['consulted']+=1
        old=previous.get(url)
        try:
            doc=inspect_document(bank,url,reader(bank,url))
        except (OSError,ValueError,TimeoutError) as error:
            metrics['blocked']+=1
            code=str(getattr(error,'code',type(error).__name__))
            queue.append(dict(bank=bank,url=url,status='pending',reason='acceso o lectura pendiente · '+code,
                              id=review_id(bank,url,['blocked',code,(old or {}).get('sha256')])))
            continue
        metrics['with_text']+=int(doc['has_text'])
        metrics['incomplete']+=int(doc['incomplete'])
        reasons=changes(old,doc)
        if not reasons:
            # A fresh parser may recover text from an unchanged older snapshot.
            doc['revision']=old.get('revision',0)
            snapshots[url]=doc
            continue
        metrics['changed']+=int(bool(old))
        doc['revision']=(old or {}).get('revision',0)+1
        snapshots[url]=doc
        version=[doc['revision'],(old or {}).get('sha256'),doc['sha256']]
        queue.append(dict(bank=bank,url=url,status='pending',reason=' · '.join(reasons),
                          id=review_id(bank,url,version),before=old,after=doc))
        for link in sorted(set(doc['links'])-set((old or {}).get('links',[]))-known):
            metrics['discovered']+=1
            known.add(link)
            queue.append(dict(bank=bank,url=link,status='pending',reason='posible campaña nueva',
                              id=review_id(bank,link,'discovery'),source=url))
    return dict(day=str(day_now()),documents=snapshots,queue=review_queue(queue),metrics=metrics)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--previous',type=Path)
    parser.add_argument('--summary',action='store_true',help='Resumen privado para importar en el panel')
    parser.add_argument('--bank',choices=ROUTES)
    parser.add_argument('--fetch',action='store_true',help='Consulta HTTP estática solo con acceso autorizado')
    parser.add_argument('--offset',type=int,default=0)
    parser.add_argument('--resolve',action='append',help='Cerrar revisión por ID, sin aprobar ni consultar')
    args=parser.parse_args()
    index=seeds(read(ROOT/'docs/control-center/RESEARCH.json')['records'])
    targets=[(b,u) for b in index if not args.bank or args.bank==b for u in sorted(index[b])]
    if args.summary:
        if not args.previous or args.fetch or args.resolve:
            parser.error('--summary requiere solo --previous')
        queue=review_queue(read(args.previous)['queue'])
        output={'queue':[{k:q[k] for k in ('id','bank','url','reason','status')} for q in queue]}
    elif args.resolve:
        if args.fetch or not args.previous:
            parser.error('--resolve requiere --previous y no admite --fetch')
        output=read(args.previous)
        output['queue']=review_queue(output['queue'],args.resolve)
    elif args.fetch:
        previous=read(args.previous) if args.previous else {}
        start=max(0,args.offset)
        output=collect(targets[start:start+24],previous.get('documents',{}),PublicReader(),previous.get('queue',[]))
    else:
        output=[dict(bank=b,url=u,status='pending') for b,u in targets]
    print(json.dumps(output,ensure_ascii=False,indent=2))
