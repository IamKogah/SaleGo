"""Approved December variants only. Discovery has no write path into this module."""
import datetime as dt
import hashlib
import json
from pathlib import Path

APPROVED = json.loads((Path(__file__).resolve().parents[1]/'data/activation696.json').read_text())


def digest(record):
    return hashlib.sha256(json.dumps(record,sort_keys=True,ensure_ascii=False).encode()).hexdigest()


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
    # A shared code is one pool across merchants, never one pool per card or shop.
    groups={}
    for row in rows:
        group=row.get('coupon_group')
        if not group:
            continue
        key=(row['bank'],row['coupon_code'])
        rule=(group,row['usage_limit'],row['usage_period'],row['usage_scope'])
        if groups.setdefault(key,rule)!=rule or not row.get('manual696'):
            raise ValueError('Límite de cupón compartido incoherente')


def distinct(a,b):
    if {a['id'],b['id']}=={'mach696-copec-credito','multi696-293'}:
        fuel,travel=(a,b) if a['id']=='mach696-copec-credito' else (b,a)
        # Two individually approved clauses in the same December legal document.
        source=Path(__file__).resolve().parents[1]/'data/direct696.json'
        return fuel==json.loads(source.read_text())[0] and digest(travel)==APPROVED[travel['id']]['offer']
    return a['id']!=b['id'] and all(o['id'] in APPROVED and
        digest(o)==APPROVED[o['id']]['offer'] for o in (a,b))
