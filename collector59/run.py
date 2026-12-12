"""Read-only audit. Uses installed collector47 for access controls and extraction."""
import argparse, json, sys, hashlib, datetime as dt, os, html, collections
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]; HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'collector47'))
import deep, smart, multibanco as multi, audit47
from quality import inspect,revalidation
BANKS=('Tenpo','BancoEstado','Banco de Chile','Banco Falabella')
def load(p):return json.loads(p.read_text(encoding='utf-8'))
def save(p,x):
    tmp=p.with_suffix(p.suffix+'.tmp');tmp.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');tmp.replace(p)
def protected(root):
    return {str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for folder in ('data','site','scripts') for p in sorted((root/folder).rglob('*')) if p.is_file()}
def panel(out,report,rows,reviews):
    esc=lambda x:html.escape(str(x),quote=True)
    cells=[]
    for r in rows:
        q=r['quality']; u=r['url']; bank=r['bank']; link=f'<a href="{esc(u)}" target="_blank" rel="noopener noreferrer">Fuente oficial</a>' if bank in multi.SOURCES and multi.detail(bank,u) else 'URL no autorizada'
        cells.append(f'<article data-bank="{esc(bank)}"><h3>{esc(r["name"])}</h3><p>{esc(bank)} · {esc(q["kind"])} · {esc(q["percentages"])} · {esc(q["fixed_clp"])}</p><p>{esc(q["day_evidence"])} · {esc(", ".join(q["flags"]))}</p>{link}<details><summary>Evidencia original</summary><p>{esc(r.get("excerpt",""))}</p></details></article>')
    rev=''.join(f'<li>{esc(r["name"])} — {esc(r["status"])}</li>' for r in reviews)
    options=''.join(f'<option>{esc(b)}</option>' for b in ('Itaú',*BANKS))
    out.write_text('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SaleGo 5.9 Calidad</title><style>body{background:#faf6ee;color:#171719;font:16px system-ui;max-width:1000px;margin:auto;padding:20px}article{background:white;padding:16px;border-radius:12px;margin:12px 0;border:1px solid #d9d2c3}h1{background:#f2d36b;padding:18px;border-radius:12px}input,select{padding:10px;max-width:100%}p{overflow-wrap:anywhere}</style><h1>SaleGo 5.9 · Control de calidad</h1><p>Auditoría sin publicación automática. Evidencia no equivale a aprobación.</p><h2>Revalidación del suplemento</h2><ul>'+rev+'</ul><h2>Fichas de revisión</h2><input id="q" placeholder="Buscar comercio o condición"><select id="b"><option value="">Todos los bancos</option>'+options+'</select>'+''.join(cells)+'''<script>function filter(){for(const a of document.querySelectorAll('article'))a.hidden=!(a.textContent.toLowerCase().includes(q.value.toLowerCase())&&(!b.value||a.dataset.bank===b.value))}document.getElementById('q').oninput=filter;document.getElementById('b').onchange=filter;</script></html>''',encoding='utf-8')
def run(limit=3, root=ROOT, fetch=None, day=None, offline=False):
    root=Path(root).resolve();out=root/'audit59';state=root/'.salego59-state';out.mkdir(exist_ok=False);state.mkdir(exist_ok=True)
    before=protected(root);day=day or dt.datetime.now(ZoneInfo('America/Santiago')).date().isoformat()
    seed=load(HERE/'candidatos_iniciales.json'); baseline={r['url']:r for r in seed}; progress=load(HERE/'progreso_inicial.json')['queue']; archive=dict(baseline)
    p=state/'state.json'; restored=p.is_file()
    if restored:
        old=load(p)
        for b in BANKS+('Itaú',):
            for u,n in old['queue'].get(b,{}).items():
                if multi.detail(b,u) and type(n) is int and n>=0:progress[b][u]=max(progress[b].get(u,0),n)
        for r in old['rows']:
            if r.get('bank') in multi.SOURCES and multi.detail(r['bank'],r['url']):archive[r['url']]=r
    supplement=root/'site/itau_expansion.json'; offers=load(supplement) if supplement.is_file() else load(HERE/'suplemento_referencia.json')
    # Only audited public URLs; no redirects, browsers, credentials, or private routes.
    deep.core.HTML=deep.ScopedHTML; f=fetch or deep.DeepFetcher(deep.core,auth=''); reviews=[];errors=[];stats={};fresh={}
    def query(b,u):
        if not multi.detail(b,u):return None
        try:
            row=audit47.extract(b,u,f(u,multi.SOURCES[b][1]),day);fresh[u]=row;archive[u]=row;return row
        except Exception as e:errors.append({'bank':b,'url':u,'error':str(e)[:250]});return None
    # Rotate active approved offers across runs. Never treat unchanged hash as new approval.
    checked=old.get('checked',{}) if restored else {}; selected=[]
    if not offline:
        selected=sorted((o for o in offers if o['end']>=day),key=lambda o:checked.get(o['url'],0))[:max(1,limit*2)]
        for o in selected:
            if multi.SOURCES['Itaú'][1] in getattr(f,'stopped',set()):break
            query('Itaú',o['url']);checked[o['url']]=max(checked.values(),default=0)+1
        for b in ('Itaú',*BANKS):
            base,host=multi.SOURCES[b];q=progress[b]; n=0; success=0
            try:
                if host in getattr(f,'stopped',set()):raise PermissionError('Fuente detenida')
                page=f(base,host)
                for u in multi.links(b,base,page.links):q.setdefault(u,0)
            except Exception as e:errors.append({'bank':b,'url':base,'error':str(e)[:250]})
            for u in sorted((u for u in q if multi.detail(b,u) and (b!='Itaú' or q[u]==0)),key=lambda u:q[u])[:limit]:
                if host in getattr(f,'stopped',set()):break
                n+=1;q[u]+=1;success+=query(b,u) is not None
            stats[b]={'discovered':len(q),'attempted':n,'retrieved':success}
    for o in offers:
        status=revalidation(o,baseline.get(o['url']),fresh.get(o['url']),day)
        reviews.append({'name':o['name'],'url':o['url'],'id':o['id'],'status':status,'attempted_this_run':o['url'] in {x['url'] for x in selected}})
    rows=[{**r,'quality':inspect(r)} for r in archive.values()]
    central=root/'site/ofertas.json'; catalog=load(central) if central.is_file() else []
    if not isinstance(catalog,list):raise ValueError('Formato de catálogo central inesperado')
    groups=collections.defaultdict(list)
    for o in [*catalog,*offers]:
        groups[(str(o.get('bank','')).casefold(),str(o.get('name','')).casefold())].append(o.get('id'))
    inventory={'central_present':central.is_file(),'central_records':len(catalog),'expired_ids':[o.get('id') for o in [*catalog,*offers] if isinstance(o.get('end'),str) and o['end']<day],'possible_duplicate_groups':[{'bank':k[0],'name':k[1],'ids':v} for k,v in groups.items() if len(v)>1]}
    save(out/'inventario.json',inventory)
    if before!=protected(root):raise RuntimeError('Producción modificada')
    report={'version':'5.9','date':day,'offline':offline,'restored_state':restored,'production_untouched':True,'protected_hashes':before,'published':0,'rows':len(rows),'quality_types':dict(collections.Counter(r['quality']['kind'] for r in rows)),'revalidation':dict(collections.Counter(r['status'] for r in reviews)),'banks':stats,'errors':errors,'inventory':{'central_present':inventory['central_present'],'expired':len(inventory['expired_ids']),'possible_duplicate_groups':len(inventory['possible_duplicate_groups'])}}
    for name,x in [('informe.json',report),('candidatos_calidad.json',rows),('revalidacion.json',reviews),('progreso.json',{'queue':progress})]:save(out/name,x)
    panel(out/'panel.html',report,rows,reviews)
    save(p,{'queue':progress,'rows':list(archive.values()),'checked':checked});print(json.dumps(report,ensure_ascii=False,indent=2));return report
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--limit',type=int,choices=[3,6],default=3);p.add_argument('--offline',action='store_true');a=p.parse_args();run(a.limit,offline=a.offline)
