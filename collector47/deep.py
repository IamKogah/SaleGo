"""Read-only candidate extraction. No publication, even after review."""
import re, json, hashlib, datetime as dt, argparse, urllib.error, os
from pathlib import Path
from zoneinfo import ZoneInfo
import actualizar as core
import multibanco as multi
import smart, evidence, date_roles696
BANKS=('Itaú','Tenpo','BancoEstado','Banco de Chile','Banco Falabella')
EXTRA={'Itaú':['https://itaubeneficios.cl/beneficios/beneficios-y-descuentos/ruta-gourmet/']}
BaseHTML=core.HTML
class DateContextHTML(BaseHTML):
    # Retain block boundaries for evidence only; BaseHTML.content stays unchanged.
    def handle_endtag(self,tag):
        super().handle_endtag(tag)
        if not self.skip and tag in ('p','li','div','h1','h2','h3','tr','section'):
            self.parts.append('\n')
    def handle_starttag(self,tag,attrs):
        super().handle_starttag(tag,attrs)
        if not self.skip and tag=='br':self.parts.append('\n')
    def date_context(self):
        return '\n'.join(' '.join(line.split()) for line in ' '.join(self.parts).splitlines())

class ScopedHTML(DateContextHTML):
    def __init__(self):
        super().__init__(); self.omit=0; self.regions=[]; self.active=[]
    def handle_starttag(self,tag,attrs):
        if tag in ('nav','footer','header','aside'): self.omit+=1
        if tag in ('main','article') and not self.omit:
            self.active.append((tag,DateContextHTML()))
        if not self.omit:
            super().handle_starttag(tag,attrs)
            for _,p in self.active:p.handle_starttag(tag,attrs)
    def handle_endtag(self,tag):
        if tag in ('nav','footer','header','aside'):
            self.omit=max(0,self.omit-1);return
        if not self.omit:
            super().handle_endtag(tag)
            for _,p in self.active:p.handle_endtag(tag)
            if self.active and self.active[-1][0]==tag:self.regions.append(self.active.pop()[1])
    def handle_data(self,data):
        if not self.omit:
            super().handle_data(data)
            for _,p in self.active:p.handle_data(data)

def extract(bank,u,page,day):
    # Prefer a single semantic region with merchant heading; never combine different regions.
    regions=[p for p in getattr(page,'regions',[]) if p.headings and len(p.content())>=80]
    articles=[p for p in regions if any(t=='h1' for t,_ in p.headings)]
    candidates=articles or regions
    scoped=min(candidates,key=lambda p:len(p.content())) if candidates else page
    text=scoped.content(); heads=multi.sections(scoped)[1]
    # Stop at explicit related-offer sections. Preserve terms after description.
    text=re.split(r'\b(?:Otros beneficios|Beneficios relacionados|También te puede interesar|Galería|Descarga la app)\b',text,maxsplit=1,flags=re.I)[0]
    # Evidence is never used as an automatic approval.
    ev=evidence.extract(text); folded=multi.fold(text)
    money=r'\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|[.,]\d)'
    for m in re.finditer(r'(?:tope(?:\s+de\s+descuento)?|descuento\s+maximo|monto\s+maximo\s+de\s+descuento)\s*(?:es\s+)?(?:de\s+)?(?:hasta\s+)?[:]?\s*'+money,folded):
        v=int(m[1].replace('.','')); c=folded[max(0,m.start()-35):m.end()+80]
        if v and not any(x['clp']==v for x in ev['caps']):ev['caps'].append({'clp':v,'context':c})
    # Monthly cap with intervening card conditions: preserve evidence, not a universal cap.
    for m in re.finditer(r'\bmaximo descuento mensual\b[^;.!?\$]{0,220}'+money,folded):
        v=int(m[1].replace('.',''))
        if v and not any(x['clp']==v for x in ev['caps']):
            ev['caps'].append({'clp':v,'context':m[0],'period_hint':'monthly'})
    ev['card_context']=[m[0] for m in re.finditer(r'[^.!?;]{0,70}\b(?:tarjetas? de (?:credito|debito|prepago)|tarjetas? itau|cmr|visa|mastercard)\b[^.!?;]{0,100}',folded)][:12]
    ev['percentages']=sorted({int(x) for x in re.findall(r'(?<!\d)(\d{1,3})\s*%',folded) if 0<int(x)<=100})
    ev['date_ranges']=sorted(multi.date_ranges(text));ev['specific_dates']=multi.explicit_dates(text)
    role_text=scoped.date_context() if hasattr(scoped,'date_context') else text
    role_text=re.split(r'\b(?:Otros beneficios|Beneficios relacionados|También te puede interesar|Galería|Descarga la app)\b',role_text,maxsplit=1,flags=re.I)[0]
    ev['date_role_hints']=date_roles696.extract_roles(role_text)
    ev['conflicting_caps']=len({x['clp'] for x in ev['caps']})>1 or bool(ev['caps'] and ev['explicit_no_cap'])
    ev['scope']='semantic_region' if scoped is not page else 'page_fallback'
    class View:
        headings=scoped.headings
        def content(self):return text
    record,reason=multi.extract(bank,u,View(),day)
    if re.search(r'\b(?:pagina no encontrada|la pagina que buscas no esta disponible)\b',folded):
        record=None;reason='Página no disponible (respuesta HTML)'
    # Unresolved template variables must not be treated as real conditions.
    if re.search(r'\$\{[^}]+\}|\{\{[^}]+\}\}',text):record=None;reason='Plantilla dinámica sin resolver'
    fingerprint=hashlib.sha256(text.encode()).hexdigest()
    return dict(bank=bank,url=u,checked=day,hash=fingerprint,name=(record or {}).get('name') or (heads[0][1] if heads else u.rsplit('/',1)[-1]),record=record,evidence=ev,reason=reason or 'Revisión humana obligatoria',status='review_required',excerpt=text[:12000],truncated=len(text)>12000)

# Controlled render only after successful ordinary HTTP, and explicit authorization.
class DeepFetcher(smart.SmartFetcher):
    def __call__(self,u,host):
        if host in self.stopped:raise PermissionError('Fuente detenida')
        try:
            page=self.core.fetch(u,host)
            if smart.challenge(page.content()):raise PermissionError('Verificación humana o bloqueo')
        except Exception as e:
            if smart.blocked(e):self.stopped.add(host)
            raise
        s=self.stats[host];s['http_ok']+=1;rule=self.auth.get(host);s['browser_enabled']=bool(rule)
        bank=next(b for b,(_,h) in self.core.SOURCES.items() if h==host)
        is_detail=multi.detail(bank,u)
        incomplete=(extract(bank,u,page,'1900-01-01')['record'] is None if is_detail else not any(multi.detail(bank,__import__('urllib.parse',fromlist=['urljoin']).urljoin(u,x)) for x in page.links))
        if not(rule and incomplete and smart.permitted(u,host,rule) and self.browser_count<8 and s['browser_attempts']<3):return page
        self.browser_count+=1;s['browser_attempts']+=1
        try:
            rendered=self.renderer(u,host,rule)
            if smart.challenge(rendered.content()):raise PermissionError('Bloqueo en navegador')
            s['browser_ok']+=1
            return rendered if rendered.content() or rendered.links else page
        except Exception as e:
            s['browser_errors'].append(str(e)[:300])
            if smart.blocked(e):self.stopped.add(host);raise
            return page

def run(root,output,day,limit=6,previous=None,fetcher=None):
    root=Path(root).resolve(); output=Path(output).resolve()
    if output.is_relative_to(root) and output.parent!=root:raise ValueError('Salida debe ser carpeta separada')
    output.mkdir(parents=True,exist_ok=False)
    protected=[root/'data'/n for n in ('radar.sqlite3','aprobadas.json','pendientes.json')]+[root/'site'/'ofertas.json']
    before={str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in protected if p.is_file()}
    seeds=json.loads(Path(__file__).with_name('seed45.json').read_text()); old={}
    if previous:
        old=json.loads(Path(previous).read_text());old=old.get('queue',{})
    queue={}; rows=[]; report={}
    f=fetcher or DeepFetcher(core)
    for bank in BANKS:
        base,host=multi.SOURCES[bank]; errors=[]; urls=set(seeds.get(bank,[]))|set(old.get(bank,{})); counts=old.get(bank,{})
        for portal in [base]+EXTRA.get(bank,[]):
            try:urls.update(multi.links(bank,portal,f(portal,host).links))
            except Exception as e:
                errors.append({'url':portal,'error':str(e)[:300]})
                if smart.blocked(e):break
        urls={u for u in urls if multi.detail(bank,u)}
        order=sorted(urls,key=lambda u:(counts.get(u,0),seeds.get(bank,[]).index(u) if u in seeds.get(bank,[]) else 9999,u)); state={u:counts.get(u,0) for u in order}; checked=0
        for u in order[:limit]:
            if host in getattr(f,'stopped',set()):break
            try:
                page=f(u,host); rows.append(extract(bank,u,page,day));checked+=1
            except Exception as e:
                errors.append({'url':u,'error':str(e)[:300]})
                if smart.blocked(e):break
            finally:state[u]+=1
        queue[bank]=state;report[bank]={'discovered':len(urls),'checked':checked,'structured':sum(x['bank']==bank and x['record'] is not None for x in rows),'errors':errors,'browser':dict(getattr(f,'stats',{}).get(host,{}))}
    after={str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in protected if p.is_file()}
    if before!=after:raise RuntimeError('Archivos protegidos cambiaron durante auditoría')
    info={'version':'4.6','date':day,'sources':report,'review_count':len(rows),'published':0,'production_untouched':True,'sha256':before}
    for n,v in [('informe.json',info),('candidatos.json',rows),('progreso.json',{'queue':queue})]:(output/n).write_text(json.dumps(v,ensure_ascii=False,indent=2))
    from panel import build
    build(rows,info,output/'panel.html');print(json.dumps(info,ensure_ascii=False,indent=2));return info
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',default='audit46');p.add_argument('--limit',type=int,default=6);p.add_argument('--previous');a=p.parse_args()
    # Replace parser only for actual HTTP/browser, retaining base class for semantic subregions.
    core.HTML=ScopedHTML
    run(core.ROOT,a.output,dt.datetime.now(ZoneInfo('America/Santiago')).date().isoformat(),max(1,min(12,a.limit)),a.previous)
