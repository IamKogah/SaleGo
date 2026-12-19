"""Approved December variants only. Discovery has no write path into this module."""
import datetime as dt
import hashlib
import json
from pathlib import Path

REGIONAL = json.loads((Path(__file__).resolve().parents[1]/'data/regional70.json').read_text())['records']
FINTECH = json.loads((Path(__file__).resolve().parents[1]/'data/fintech70.json').read_text())['records']
MANUAL_OFFERS = {**REGIONAL, **FINTECH}
REGIONAL_SOURCES = {(r['bank'],r['url']) for r in MANUAL_OFFERS.values()}

APPROVED = json.loads((Path(__file__).resolve().parents[1]/'data/activation696.json').read_text())


def digest(record):
    return hashlib.sha256(json.dumps(record,sort_keys=True,ensure_ascii=False).encode()).hexdigest()


def validate_regional(row,today):
    pin=MANUAL_OFFERS.get(row['id'])
    if not pin or digest(row)!=pin['offer'] or not row.get('manual696'):
        raise ValueError('Ficha regional fuera de aprobación')
    if not 0 <= (today-dt.date.fromisoformat(row['checked'])).days <= 7:
        raise ValueError('Revalidar ficha regional')
    reward=row.get('reward_kind','direct')
    if reward!='direct' and not (reward=='cashback' and row.get('reviewed_cashback') is True):
        raise ValueError('Recompensa regional sin revisión manual')


def validate_activation(row,research,today):
    pair=APPROVED.get(row['id'])
    if not pair or digest(row)!=pair['offer']:
        raise ValueError('Variante fuera de aprobación')
    name=row['name']+(' — Itaú Business' if row.get('business_url') else '')
    sources=[x for x in research if x['bank']==row['bank'] and x['merchant'] in (row['name'],name)
             and (not row.get('business_url') or x['sources'][0]['url']==row['business_url'])]
    if len(sources)!=1 or digest(sources[0])!=pair['evidence'] or sources[0]['status']!='verified':
        raise ValueError('Revalidar condiciones bancarias')
    if not 0 <= (today-dt.date.fromisoformat(row['checked'])).days <= 7:
        raise ValueError('Revalidar ficha multibanco')


def validate_coupons(rows):
    # Only issuer-listed restaurants have a counter. Cap scope remains unknown.
    restaurants=set()
    for row in rows:
        if not row.get('coupon_group'):
            continue
        slug=row.get('coupon_restaurant')
        if (not row.get('manual696') or digest(row)!=APPROVED.get(row['id'],{}).get('offer')
                or row.get('cap_scope') is not None or slug and slug in restaurants
                or row.get('usage_scope')!=('customer_restaurant' if slug else None)):
            raise ValueError('Límite de cupón compartido incoherente')
        if slug:
            restaurants.add(slug)


def distinct(a,b):
    if a['url']==b['url'] and any(x['id'] in FINTECH for x in (a,b)):
        def reviewed(x):
            if x['id']=='mach696-copec-credito':
                return x==json.loads((Path(__file__).resolve().parents[1]/'data/direct696.json').read_text())[0]
            return digest(x)==(FINTECH.get(x['id']) or APPROVED.get(x['id'],{})).get('offer')
        return a['name']!=b['name'] and reviewed(a) and reviewed(b)
    if a['id']!=b['id'] and all(o['id'] in REGIONAL and digest(o)==REGIONAL[o['id']]['offer'] for o in (a,b)):
        return (a['name'],a['card'],a['discount'],a.get('minimum_clp'),a.get('cap_clp')) != (b['name'],b['card'],b['discount'],b.get('minimum_clp'),b.get('cap_clp'))
    if {a['id'],b['id']}=={'mach696-copec-credito','multi696-293'}:
        fuel,travel=(a,b) if a['id']=='mach696-copec-credito' else (b,a)
        # Two individually approved clauses in the same December legal document.
        source=Path(__file__).resolve().parents[1]/'data/direct696.json'
        return fuel==json.loads(source.read_text())[0] and digest(travel)==APPROVED[travel['id']]['offer']
    return a['id']!=b['id'] and all(o['id'] in APPROVED and
        digest(o)==APPROVED[o['id']]['offer'] for o in (a,b))
