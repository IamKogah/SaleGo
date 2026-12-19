"""Publicación conservadora. La investigación nunca se importa al catálogo."""
import argparse
import json
import re
from collections import Counter
from urllib.parse import urlsplit
from integrity68 import norm
from precision673 import HOSTS, validate

from cross693 import audit
from activation696 import APPROVED, REGIONAL, validate_activation, validate_coupons, validate_regional
from integrity68 import FILES, date, inspect, read, urlkey
from precision673 import ROOT, day_now, write
from temu695 import URL, confirmed

HOLDS = ROOT/'data/quarantine695.json'
RESEARCH = ROOT/'docs/control-center/RESEARCH.json'


# Additional issuer domains for evidence only. Never expand catalog permissions.
ISSUERS = {
    'Banco de Chile': {'sitiospublicos.bancoedwards.cl'},
    'MACHBANK': {'bases.somosmach.com'},
    'Cencosud Scotiabank': {'www.tarjetacencosud.cl'},
    'Scotiabank': {'appservtrx.scotiabank.cl','www.scotiarewards.cl'},
}


def bank_source(row):
    hosts = HOSTS.get(row['bank'], set()) | ISSUERS.get(row['bank'], set())
    return next((s for s in row['sources'] if urlsplit(urlkey(s['url'])).hostname in hosts), None)


def research_summary(data, today):
    counts = Counter()
    seen = set()
    for r in data['records']:
        if not set(data['record_fields']) <= r.keys() or r['status'] not in data['allowed_status']:
            raise ValueError('Registro de investigación inválido')
        if r['status'] == 'verified' and (r['conflicts'] or not r['discount'] or not r['end']):
            raise ValueError('Conflicto o condiciones incompletas en evidencia verificada')
        if date(r['checked']) > today or not r['sources']:
            raise ValueError('Falta evidencia fechada')
        if r['start'] and r['end'] and date(r['start']) > date(r['end']):
            raise ValueError('Vigencia invertida')
        issuer = bank_source(r)
        if r['status'] == 'verified' and not issuer:
            raise ValueError('Falta evidencia bancaria')
        key = (norm(r['bank']), norm(r['merchant']), r['start'], r['end'],
               tuple(sorted(r['days'] or [])), tuple(sorted(r['channels'] or [])),
               norm(r['cards'] or ''), norm(r['required_plan'] or ''))
        if key in seen:
            raise ValueError('Campaña y variante duplicadas')
        seen.add(key)
        for source in r['sources']:
            urlkey(source['url'])
            if date(source['checked']) > today or not source['evidence'].strip():
                raise ValueError('Fuente sin respaldo')
        status = 'expired' if r['end'] and date(r['end']) < today else r['status']
        counts[status] += 1
    return counts


def review(catalogs, holds, sources, today):
    structure = inspect(catalogs, today)
    if structure['errors']:
        raise ValueError(structure['errors'])
    for ident, entry in holds.items():
        if not ident or not entry['reason'].strip() or date(entry['checked']) > today:
            raise ValueError('Cuarentena sin justificación')
        urlkey(entry['source'])
    rows = [o for name in FILES for o in catalogs[name]]
    # Only explicitly reviewed ongoing campaigns. A missing start alone proves nothing.
    ongoing = {
        'chile69-io',
        'chile69-fuente-las-pircas',
        'chile69-lebol-restobar',
        'chile69-adelma-restaurant',
        'chile69-alma-chilanga',
        'chile69-restaurante-hotel-cabana-del-lago',
        'chile69-otra-cozza',
        'chile69-basildon-listening-restobar',
        'chile69-la-olla',
        'chile69-marcopolo',
        'chile69-la-barquera',
        'chile69-marliz',
        'chile69-rent-a-car-s-sur',
        'chile69-hertz-cl',
        'chile69-experiencia-domo',
        'chile69-greenlab', 'chile69-prowashgo',
    }
    research = read(RESEARCH)['records']
    # Preserve the previously approved December snapshot. Updated research only
    # schedules a review, it cannot add purchase dates or reset the original check.
    prior = {o['id']:o for o in read(ROOT/'data/chile69_reviewed.json')
             if o.get('commercial_start', True) is None and o['checked']=='2026-12-14'}
    direct = {'mach696-copec-credito','tenpo59-papajohns-domingos'}
    for row in rows:
        if row['id'] in REGIONAL or row['id'].startswith(('reg70-', 'fin70-')):
            validate_regional(row,today)
            continue
        if row.get('reward_kind','direct')!='direct':
            raise ValueError('Recompensa sin autorización de compra directa')
        if row['id'] in APPROVED or row.get('manual696') or row['id'].startswith('multi696-'):
            validate_activation(row,research,today)
            continue
        if row['id'] in direct:
            matches = [r for r in research if r['bank']==row['bank'] and r['merchant']==row['name']
                       and r['status']=='verified' and not r['conflicts'] and not r['required_plan']
                       and bank_source(r) and r['cards']==row['card']
                       and all(r[k]==row.get(k) for k in ('checked','start','end','days','channels',
                                                          'discount','minimum_clp','cap_clp'))
                       and {row['url'],row.get('legal_url',row['url'])} <= {s['url'] for s in r['sources']}]
            if len(matches)!=1 or not row.get('reviewed_58'):
                raise ValueError('Condiciones de compra directa sin respaldo')
            if row['bank']=='MACHBANK':
                validate(row)
            elif not row.get('reviewed59') or row.get('kind59')!='coupon' or not row.get('legal_url'):
                raise ValueError('Cupón Tenpo incompleto')
        if row['id'] in prior:
            validate(row)
            matches = [r for r in research if r['merchant']==row['name'] and r['bank']==row['bank']
                       and r['status']=='verified' and not r['conflicts'] and r['start'] is None
                       and r['sources'][0]['url']==row['url'] and bank_source(r)
                       and set(row['days']) <= set(r['days'] or [])
                       and all(r[k]==row.get(k) for k in ('channels','discount','end','cap_clp'))]
            if row!=prior[row['id']] or len(matches)!=1 or not 0 <= (today-date(row['checked'])).days <= 7:
                raise ValueError('Ficha histórica fuera de revisión: '+row['id'])
            continue
        if row['id'] not in ongoing and row.get('commercial_start', True) is not None:
            continue
        validate(row)
        evidence = [r for r in research if r['bank']==row['bank']
                    and r['merchant']==row['name'] and r['status']=='verified'
                    and r['start'] is None and not r['conflicts']
                    and {row['url'], row['review_source']} <= {s['url'] for s in r['sources']
                                                               if s['checked']==row['checked']}]
        if (row['id'] not in ongoing or row.get('commercial_start', True) is not None
                or len(evidence)!=1 or evidence[0]['cards']!=row['card']
                or evidence[0]['required_plan'] or not bank_source(evidence[0])
                or row['review_source']==row['url']
                or (evidence[0]['cap_period']=='por mesa' and row.get('cap_scope')!='mesa')
                or (row['id']=='chile69-io' and not any(
                    s['url']=='https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/io'
                    and s['checked']==row['checked'] for s in evidence[0]['sources']))
                or any(evidence[0][key]!=row.get(key) for key in
                       ('checked','end','days','discount','channels','cap_clp','minimum_clp'))
                or not 0 <= (today-date(row['checked'])).days <= 7):
            raise ValueError('Continuidad sin respaldo vigente: '+row['id'])
    validate_coupons(rows)
    results = audit(rows, [], sources, today)
    details = []
    for row, item in zip(rows, results, strict=True):
        ident = row['id']
        age = (today - date(row['checked'])).days
        flags = list(item['issues'])
        if (row['url'] == URL or ident.startswith('tenpo59-temu-')) and not confirmed(row):
            flags.append('contradicción: condiciones Temu')
        if ident not in holds and (age < 0 or any(f.startswith('contradicción:') for f in flags)):
            raise ValueError('Requiere cuarentena o resolución antes de publicar: '+ident)
        details.append(dict(id=ident, age_days=age, held=ident in holds, flags=flags))
    return dict(day=str(today), total=len(rows), banks=Counter(o['bank'] for o in rows),
                ages=Counter(d['age_days'] for d in details),
                stale=sum(d['age_days'] > 7 for d in details),
                expired=sum('vencida' in d['flags'] for d in details),
                duplicates=sum('posible duplicado' in d['flags'] for d in details),
                matched=sum(not d['flags'] and not d['held'] for d in details),
                withheld=[d['id'] for d in details if d['held']], details=details)


def publishable(catalogs, holds):
    return {name:[o for o in rows if o['id'] not in holds] for name, rows in catalogs.items()}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    today = day_now()
    holds = read(HOLDS)
    html = (ROOT/'site/index.html').read_text()
    ids = json.loads(re.search(r'const blocked695=(\[.*?\]);', html).group(1))
    if sorted(ids) != sorted(holds):
        raise ValueError('La protección de copias locales no coincide con la cuarentena')
    catalogs = {f:read(ROOT/'site'/f) for f in FILES}
    report = review(catalogs, holds, read(ROOT/'data/comercios693.json'), today)
    report['research'] = research_summary(read(RESEARCH), today)
    clean = publishable(catalogs, holds)
    if inspect(clean, today)['errors']:
        raise ValueError('Catálogo resultante inválido')
    if args.apply:
        for name, rows in clean.items():
            if rows != catalogs[name]:
                write(ROOT/'site'/name, rows)
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
