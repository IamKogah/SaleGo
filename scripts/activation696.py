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
    sources=[x for x in research if x['bank']==row['bank'] and x['merchant']==name]
    if len(sources)!=1 or digest(sources[0])!=pair['evidence'] or sources[0]['status']!='verified':
        raise ValueError('Revalidar condiciones bancarias')
    if not 0 <= (today-dt.date.fromisoformat(row['checked'])).days <= 7:
        raise ValueError('Revalidar ficha multibanco')


def distinct(a,b):
    return a['id']!=b['id'] and all(o['id'] in APPROVED and
        digest(o)==APPROVED[o['id']]['offer'] for o in (a,b))
