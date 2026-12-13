"""Read-only triage: never approves or removes offers."""
import argparse, collections, json, re
from pathlib import Path
from urllib.parse import urlsplit

def audit(rows):
    if not isinstance(rows,list): raise ValueError('Expected pending list')
    out=[]; seen=set()
    for r in rows:
        if not isinstance(r,dict): raise ValueError('Invalid pending row')
        bank=str(r.get('bank','Sin banco')); url=str(r.get('url','')); rec=r.get('record') or {}; rec=rec if isinstance(rec,dict) else {}
        key=(bank,url,str(r.get('hash',''))); duplicate=key in seen; seen.add(key)
        try: u=urlsplit(url); valid=u.scheme=='https' and bool(u.hostname) and not u.username and not u.password
        except ValueError: valid=False
        preview=str(r.get('preview','')).lower()
        reason=('duplicado exacto' if duplicate else 'URL requiere revisión' if not valid else 'captura antigua' if r.get('stale') else 'texto genérico / navegación' if 'no se han encontrado resultados' in preview else 'ficha estructurada pendiente de revalidar' if rec else 'requiere fuente oficial')
        out.append(dict(bank=bank,url=url,date=r.get('date'),reason=reason,decision='NO PUBLICAR'))
    return {'total':len(rows),'unique_keys':len(seen),'banks':dict(collections.Counter(x['bank'] for x in out)),'reasons':dict(collections.Counter(x['reason'] for x in out)),'approved':0,'records':out}

def main():
    p=argparse.ArgumentParser();p.add_argument('input');p.add_argument('output');a=p.parse_args(); result=audit(json.loads(Path(a.input).read_text()));Path(a.output).write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in result.items() if k!='records'},ensure_ascii=False))
if __name__=='__main__':main()
