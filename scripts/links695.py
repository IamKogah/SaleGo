"""Comprobación manual de disponibilidad. No sigue redirecciones ni cambia checked."""
import json
import time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError, URLError
from urllib.parse import urldefrag, urljoin, urlsplit
from urllib.request import Request, build_opener
from urllib.robotparser import RobotFileParser

from activation696 import FINTECH
from commercial695 import FILES, HOLDS, RESEARCH, ROOT, day_now, read, urlkey
from precision673 import HOSTS, NoRedirect, UA, catalog_source

RESEARCH_HOSTS = {
    'farmex.cl', 'www.survip.cl', 'www.mandalafood.cl',
    'assets.falabella.com',
    'goplus.shell.cl',
    'tololo.cl',
    'ww2.copec.cl',
    'www.covermanager.com',
    'www.liderbci.cl',
    'www.piwen.cl',
    'www.shell.cl',
    'media.ucsc.cl','www.farmaciasahumada.cl',
    'all.accor.com',
    'assets.ctfassets.net',
    'personas.bancosecurity.cl','www.beneficioscoopeuch.cl','www.dalecoopeuch.cl',
    'www.heroesprepago.cl','www.cocha.com',
    'banco.bice.cl',
    'beneficioscoopeuch.cl',
    'club.cruzverde.cl',
    'europasecreta.cl',
    'rentacarmackenna.cl',
    'sushiban.cl',
    'tarjetahites.cl',
    'www.aramcoestaciones.cl',
    'www.coopeuch.cl',
    'www.hertz.cl',
    'www.scotiarewards.cl',
    'www.tarjetaabc.cl',
    'www.visa.cl',
    'www.red.cl','assets.santandermedia.com','lajauria.cl','www.tololo.cl',
    'tenpoimagesstorage2.blob.core.windows.net','experiencias.fpuntos.cl','ticketplus.cl',
    'www.americanexpress.com',
    'municipal.cl','www.meltpizzas.com',
    'www.elclubsanmiguel.com','www.transvip.cl','gamamobility.cl','sushithai.cl',
    'sitiospublicos.bancoedwards.cl','www.candelabistro.cl','www.autentikofrenchtakos.cl',
    'www.tataki.cl','www.jumbo.cl','www.dosushi.cl','appservtrx.scotiabank.cl',
    'www.donsushito.cl','www.terrazza.cl','www.puntoticket.com','www.temu.com',
    'www.mallsport.cl','jetsmart.com',
    'www.nike.cl','fabrics.cl','cl.puma.com','prowashgo.com','centrodeayuda.unimarc.cl',
    'www.tarjetacencosud.cl','www.arinikkei.cl','www.flixbus.cl','www.buinzoo.cl',
    'www.mastercard.com','ayuda.machbank.cl','www.latamairlines.com',
    'cdn.aglty.io','bases.somosmach.com','dunkin.cl'
} | set().union(*HOSTS.values())


MP_TERMS = {row['url'] for row in FINTECH.values() if row['bank']=='Mercado Pago'}


def urls():
    targets = defaultdict(set)
    def add(url):
        urlkey(url)
        host = urlsplit(url).netloc
        if host not in RESEARCH_HOSTS and not (host=='api.mercadopago.com' and url in MP_TERMS):
            raise ValueError('Dominio no revisado')
        targets[host].add(urldefrag(url).url)
    for name in FILES:
        for row in read(ROOT/'site'/name):
            if not catalog_source(row['bank'],row['url']):
                raise ValueError('URL bancaria no aprobada')
            add(row['url'])
    for row in read(RESEARCH)['records']:
        for src in row['sources']:
            add(src['url'])
    for entry in read(HOLDS).values():
        add(entry['source'])
    return targets


def classify(url, status, location):
    if 300 <= status < 400:
        if not location:
            return 'redirect_missing'
        return 'redirect_loop' if urljoin(url,location)==url else 'redirect_review'
    return str(status)


def probe(group):
    host, links = group
    client = build_opener(NoRedirect())
    def get(url):
        try:
            return client.open(Request(url,headers={'User-Agent':UA}),timeout=9)
        except HTTPError as response:
            return response
    results = dict.fromkeys(sorted(links),'robots_unavailable')
    rules = RobotFileParser()
    try:
        with get('https://'+host+'/robots.txt') as response:
            if response.code==404:
                rules.parse([])
            elif response.code==200:
                text = response.read(512001).decode(errors='replace')
                if '<html' in text[:1000].lower() or len(text)>512000:
                    return results
                rules.parse(text.splitlines())
            else:
                return results
    except (URLError,OSError,ValueError):
        return results
    rate = rules.request_rate(UA)
    delay = max(2, rules.crawl_delay(UA) or 0,
                rate.seconds/rate.requests if rate and rate.requests else 0)
    stopped = False
    for url in results:
        if stopped:
            results[url]='rate_limited'
        elif not rules.can_fetch(UA,url) or delay>30:
            results[url]='robots'
        else:
            time.sleep(delay)
            try:
                with get(url) as response:
                    results[url]=classify(url,response.code,response.headers.get('Location'))
                    stopped=response.code==429
            except (URLError,OSError,ValueError):
                results[url]='unavailable'
    return results


if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = {u:s for batch in pool.map(probe,urls().items()) for u,s in batch.items()}
    print(json.dumps({'day':str(day_now()),'http':results},ensure_ascii=False,indent=2))
