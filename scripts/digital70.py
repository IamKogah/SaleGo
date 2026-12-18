"""Validate the digital/retail review batch without granting publication."""
from collections import Counter
from itertools import chain
from pathlib import Path
import json
import re
import sys
from urllib.parse import urlsplit

from integrity68 import FILES, date, inspect, norm, read, urlkey

ROOT = Path(__file__).resolve().parents[1]
HOSTS = {
    'MACHBANK': {'bases.somosmach.com'},
    'Tenpo': {'www.tenpo.cl', 'tenpoimagesstorage2.blob.core.windows.net'},
    'Banco Falabella': {'www.bancofalabella.cl'},
    'Cencosud Scotiabank': {'www.tarjetacencosud.cl'},
    'Copec Pay': {'copecpay.cl'},
    'Lider Bci': {'www.liderbci.cl'},
    'Prex Chile': {'www.prexcard.cl'},
    'Banco Ripley': {'www.bancoripley.cl', 'ripleypuntosgo.cl'},
    'Mercado Pago': {'www.mercadopago.cl'},
}
KINDS = {'descuento_directo', 'cashback', 'puntos', 'precio_preferente', 'exencion_comision'}
SNAPSHOT = date('2026-12-18')


def merchant(row):
    return tuple(re.sub('[^a-z0-9]', '', norm(row[k])) for k in ('bank', 'name'))


def duplicate(a, b):
    if a['id'] == b['id']:
        return True
    if a['bank'] != b['bank']:
        return False
    # Banks sometimes list dozens of restaurants in one legal document.
    same_page = urlkey(a['url']) == urlkey(b['url'])
    if same_page and a['bank'] not in {'MACHBANK', 'Cencosud Scotiabank'}:
        return True
    if merchant(a) != merchant(b):
        return False
    return (max(a['start'], b['start']) <= min(a['end'], b['end'])
            and bool(set(a['days']) & set(b.get('days') or range(7)))
            and bool(set(a['channels']) & set(b.get('channels') or ['online', 'presencial'])))


def validate(batch, pending, catalogs):
    combined = {**catalogs, FILES[0]: catalogs[FILES[0]] + batch}
    report = inspect(combined, SNAPSHOT)
    if not batch or report['errors']:
        raise ValueError(report)
    for row in batch + pending:
        url = urlsplit(urlkey(row['url']))
        if url.hostname not in HOSTS[row['bank']] or not row['name'].strip():
            raise ValueError(row['url'])
        if date(row['checked']) != SNAPSHOT:
            raise ValueError(row['checked'])
    reviewed = {(merchant(r), urlkey(r['url'])) for r in batch}
    for row in pending:
        if not row['reason'].strip() or (merchant(row), urlkey(row['url'])) in reviewed:
            raise ValueError(row['name'])
    existing = list(chain.from_iterable(catalogs.values()))
    for row in batch:
        if not (row['days'] and row['channels'] and row['benefit_type'] in KINDS
                and type(row['first_purchase']) is bool
                and type(row['coupon_required']) is bool
                and row.get('coupon_scope') in (None, 'online', 'opcion_20')
                and row['start'] == (row['valid_from'] or row['checked'])
                and date(row['start']) <= SNAPSHOT <= date(row['end'])):
            raise ValueError(row['id'])
        for prior in existing:
            if duplicate(row, prior):
                raise ValueError(f"Duplicado potencial {row['id']} / {prior['id']}")
        existing.append(row)
    return report


def app_offer(source):
    """Card editions are product restrictions, separate from bank account plans."""
    row = dict(source, digital70=True)
    tier = row.pop('required_plan')
    notes = []
    if tier is not None:
        allowed = {'Banco Falabella': 'Elite', 'Cencosud Scotiabank': 'Black'}
        if tier != allowed.get(row['bank']) or tier not in row['card']:
            raise ValueError(row['id'])
        row['card_tier'] = tier
        row['card'] = 'Exclusivo con ' + row['card']
    if row['first_purchase']:
        notes.append('Solo primera compra.')
    if row['coupon_required']:
        scope = {'online': ' en línea', 'opcion_20': ' para el 20%'}.get(row.get('coupon_scope'), '')
        notes.append('Requiere cupón' + scope + '.')
    if row['coverage']:
        notes.append('Cobertura: ' + row['coverage'] + '.')
    if not row['valid_from']:
        notes.append('La fecha inicial corresponde a la revisión.')
    row['terms'] = ' '.join(notes + [row['terms']])
    return row


def check(write=False):
    batch, pending = (read(ROOT / 'data' / f'digital70_{kind}.json')
                      for kind in ('reviewed', 'pending'))
    catalogs = {name: read(ROOT / 'site' / name) for name in FILES}
    report = validate(batch, pending, catalogs)
    public = ROOT / 'site' / 'digital70.json'
    projected = [app_offer(row) for row in batch]
    if write:
        public.write_text(json.dumps(projected, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    if read(public) != projected:
        raise ValueError('Regenerar con python3 scripts/digital70.py --write')
    print(len(batch), 'revisados', len(pending), 'pendientes')
    print(Counter(row['bank'] for row in batch))
    print(report)
    return report


if __name__ == '__main__':
    check(write=sys.argv[1:] == ['--write'])
