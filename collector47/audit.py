"""Read-only repository audit; outputs only in a new temporary/audit directory."""
import argparse, datetime as dt, json, sqlite3
from pathlib import Path
from zoneinfo import ZoneInfo
import actualizar as a
import smart

def run(root, output, day, fetcher=None, limit=6):
    root=Path(root).resolve(); output=Path(output).resolve()
    # Only a new direct subdirectory in the repo, or an external directory.
    if output.is_relative_to(root) and output.parent!=root:raise ValueError('Salida debe ser carpeta nueva separada')
    output.mkdir(parents=True,exist_ok=False)
    src=root/'data/radar.sqlite3'; dst=output/'audit.sqlite3'
    if src.exists():
        with sqlite3.connect(src.as_uri()+'?mode=ro',uri=True) as old, sqlite3.connect(dst) as new:
            old.backup(new)
    approved=json.loads((root/'data/aprobadas.json').read_text())
    prior=json.loads((root/'site/ofertas.json').read_text())
    if not isinstance(approved,list) or not isinstance(prior,list):raise ValueError('Catálogo inválido')
    db=a.connect(dst)
    try:
        smart.queue_init(db);smart.seed_pending(db,root/'data/pendientes.json',day)
        offers,pending,report=a.sync(db,approved,day,fetcher=fetcher or smart.SmartFetcher(a,auth=''),limit=limit)
        if db.execute('PRAGMA integrity_check').fetchone()[0]!='ok':raise ValueError('Copia SQLite inválida')
    finally:db.close()
    old_ids={x['id'] for x in prior if x.get('end','')>=day}; new_ids={x['id'] for x in offers}
    report.update(audit_only=True,previous_total=len(prior),previous_unexpired=len(old_ids),missing_previous_ids=sorted(old_ids-new_ids),candidate_total=len(offers),new_ids=sorted(new_ids-old_ids),published=0,production_untouched=True)
    for name,value in [('ofertas_candidatas.json',offers),('pendientes.json',pending),('informe.json',report)]:a.write(output/name,value)
    print(json.dumps(report,ensure_ascii=False,indent=2));return report
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',default='audit45');p.add_argument('--limit',type=int,default=6);args=p.parse_args()
    run(a.ROOT,Path(args.output),dt.datetime.now(ZoneInfo('America/Santiago')).date().isoformat(),limit=max(0,min(12,args.limit)))
