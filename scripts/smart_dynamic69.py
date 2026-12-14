"""Optional, explicitly authorized rendering for the read-only Chile renewal audit."""
import os
from collections import Counter
from types import SimpleNamespace
from urllib.parse import urlsplit

import actualizar
import smart
from precision673 import Evidence, Fetcher, UA, hints, urlkey, chile_detail_links

BANK='Banco de Chile'
HOST='sitiospublicos.bancochile.cl'
MAX_BROWSER=4

class RenderEvidence(Evidence):
    def content(self):
        return ' '.join(' '.join(self.parts).split())

class DynamicFetcher:
    def __init__(self,auth=None,http=None,renderer=None,limit=MAX_BROWSER):
        self.http=http if http is not None else Fetcher()
        self.auth=smart.authorization(auth if auth is not None else os.environ.get('SALEGO_BROWSER_AUTHORIZATION',''),
                                      {h for _,h in actualizar.SOURCES.values()})
        self.limit=max(0,min(MAX_BROWSER,int(limit)))
        self.stats=Counter()
        self.stopped=False
        core=SimpleNamespace(SOURCES=actualizar.SOURCES,UA=UA,robots=self.http.robots,last=self.http.last,HTML=RenderEvidence)
        self.renderer=renderer if renderer is not None else smart.SmartFetcher(core,auth='').render

    def __call__(self,bank,url):
        if bank!=BANK or not chile_detail_links('https://'+HOST+'/personas/beneficios/todos-los-beneficios',[url],1):
            raise PermissionError('Solo fichas públicas de Banco de Chile')
        if self.stopped:
            raise PermissionError('Fuente detenida por restricción de acceso')
        try:
            result=self.http(bank,url)
            final,body,links,structured,meta=result
            if smart.challenge(body):
                raise PermissionError('Página de bloqueo o verificación humana')
        except Exception as exc:
            if smart.blocked(exc):
                self.stopped=True
                self.stats['access_stopped']+=1
            raise
        self.stats['http_ok']+=1
        if urlkey(final)!=urlkey(url):
            return result
        flags=hints(bank,body,structured)['flags']
        if len(body)>=200 and 'contenido dinámico incompleto' not in flags:
            return result
        self.stats['incomplete_http']+=1
        host=urlsplit(final).netloc
        rule=self.auth.get(host)
        if not rule or not smart.permitted(final,host,rule):
            self.stats['render_not_authorized']+=1
            return result
        robots=self.http.robots.get(host)
        if not robots or not robots.can_fetch(UA,final):
            self.stats['access_stopped']+=1
            self.stopped=True
            raise PermissionError('robots.txt no autoriza navegador')
        if self.stats['render_attempts']>=self.limit:
            self.stats['render_budget_exhausted']+=1
            return result
        self.stats['render_attempts']+=1
        try:
            page=self.renderer(final,host,rule)
            page.close()
            rendered=page.content()
            if smart.challenge(rendered):
                raise PermissionError('Navegador recibió página de bloqueo')
            if len(rendered)<200 or 'contenido dinámico incompleto' in hints(bank,rendered,page.structured)['flags']:
                self.stats['render_incomplete']+=1
                return result
            self.stats['render_evidence']+=1
            return final,rendered,page.links,page.structured[:40],page.meta
        except Exception as exc:
            self.stats['render_error']+=1
            if smart.blocked(exc):
                self.stopped=True
                self.stats['access_stopped']+=1
                raise
            return result

    def diagnostics(self):
        return {'browser_authorized_for_host':HOST in self.auth,'browser_limit':self.limit,
                'stopped':self.stopped,**dict(self.stats)}
