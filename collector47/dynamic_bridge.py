"""Read-only Banco de Chile pilot; never approves or publishes offers."""
import argparse
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
import deep
import smart

BANK = 'Banco de Chile'
HOST = 'sitiospublicos.bancochile.cl'
SLUGS = ('fabrics', 'loston-burger', 'taringuita-mall-sport',
         'don-sushito-justo', 'tataki-justo')

def pilot(fetcher, day):
    rows = []
    for slug in SLUGS:
        url = 'https://' + HOST + '/personas/beneficios/detalle/' + slug
        try:
            page = fetcher(url, HOST)
            row = deep.extract(BANK, url, page, day)
            row['status'] = 'review_required'
            rows.append(row)
        except Exception as exc:
            rows.append(dict(url=url, checked=day, status='pending',
                             error=str(exc)[:300]))
            if smart.blocked(exc):
                break
    return dict(checked=day, attempted=len(rows), published=0,
                records=rows, browser=dict(getattr(fetcher, 'stats', {}).get(HOST, {})))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    # Exclusive creation, outside the repository; no catalog writes.
    root = Path(__file__).resolve().parents[1]
    output = args.output.resolve()
    if output.is_relative_to(root):
        parser.error('Output must be outside repository')
    deep.core.HTML = deep.ScopedHTML
    fetcher = deep.DeepFetcher(deep.core)
    day = datetime.now(ZoneInfo('America/Santiago')).date().isoformat()
    with output.open('x', encoding='utf-8') as stream:
        json.dump(pilot(fetcher, day), stream, ensure_ascii=False, indent=2)

if __name__ == '__main__':
    main()
