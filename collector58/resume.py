"""Resume read-only audit47 from durable seed or Actions cache. Never publishes."""
import argparse, json, sys, datetime as dt, hashlib
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'collector47'))

def read(p):return json.loads(p.read_text(encoding='utf-8'))
def write(p,data):p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def merge_progress(seed,previous):
    # Keep all bank queues and never roll back the known attempt counters.
    if not isinstance(previous,dict) or not isinstance(previous.get('queue'),dict):raise ValueError('Progreso inválido')
    out=json.loads(json.dumps(seed))
    for bank,q in previous['queue'].items():
        if bank not in out['queue'] or not isinstance(q,dict):raise ValueError('Banco o cola inválida')
        for url,n in q.items():
            if not isinstance(url,str) or not url.startswith('https://') or type(n) is not int or n<0:raise ValueError('Entrada inválida')
            out['queue'][bank][url]=max(out['queue'][bank].get(url,0),n)
    return out

def merge_rows(*groups):
    out={}
    for group in groups:
        if not isinstance(group,list):raise ValueError('Candidatos inválidos')
        for row in group:
            if not isinstance(row,dict) or not isinstance(row.get('url'),str):raise ValueError('Ficha inválida')
            out[row['url']]=row
    return list(out.values())

def run(limit=12, state=None, output=None):
    import audit47,deep
    state=Path(state or ROOT/'.salego58-state').resolve(); output=Path(output or ROOT/'audit58').resolve()
    if state!=ROOT/'.salego58-state' or output!=ROOT/'audit58':raise ValueError('Rutas de auditoría no permitidas')
    seed=read(HERE/'progreso_inicial.json'); initial=read(HERE/'candidatos_iniciales.json')
    state.mkdir(exist_ok=True); p=state/'progreso.json'; c=state/'candidatos_acumulados.json'
    restored=p.exists() and c.exists(); previous=merge_progress(seed,read(p)) if restored else seed
    archive=merge_rows(initial,read(c)) if restored else initial
    write(p,previous)
    def protected():
        hashes=audit47.hashes(ROOT)
        extra=ROOT/'site/itau_expansion.json'
        if extra.is_file():hashes['site/itau_expansion.json']=hashlib.sha256(extra.read_bytes()).hexdigest()
        return hashes
    before=protected();deep.core.HTML=deep.ScopedHTML
    info=audit47.run(ROOT,output,p,dt.datetime.now(ZoneInfo('America/Santiago')).date().isoformat(),limit)
    progress=read(output/'progreso.json'); merged=merge_rows(archive,read(output/'candidatos.json'))
    if before!=protected():raise RuntimeError('Producción modificada')
    write(output/'candidatos_acumulados.json',merged)
    info.update({'sha256_extended':before,'resume_version':'5.8','restored_state':restored,'accumulated_unique':len(merged),'seed_reviewed':sum(n>0 for n in seed['queue']['Itaú'].values()),'current_reviewed':sum(n>0 for n in progress['queue']['Itaú'].values())})
    write(output/'informe.json',info);write(p,progress);write(c,merged)
    print(json.dumps(info,ensure_ascii=False,indent=2))
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--limit',type=int,choices=[6,12],default=12);run(parser.parse_args().limit)
