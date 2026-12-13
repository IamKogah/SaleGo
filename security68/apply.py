"""Apply or verify the reviewed SaleGo 6.8 integration; fail on partial/incompatible changes."""
from pathlib import Path
import argparse

def replace_once(s, old, new):
    if s.count(old)!=1: raise ValueError('Base incompatible: '+old[:70])
    return s.replace(old,new,1)

def transform(s, changes):
    for old,new in changes: s=replace_once(s,old,new)
    return s

def apply_or_verify(s, changes):
    try:
        return transform(s, changes)
    except ValueError as original:
        try:
            base=transform(s, [(new,old) for old,new in reversed(changes)])
            if transform(base, changes)!=s: raise ValueError('Integracion parcial')
        except ValueError:
            raise original from None
        return s

PATCH_HTML_CHANGES = [("'brand-visits-v1','cards61','dark-v2'];", "'brand-visits-v1','cards61','dark-v2','personal63'];"), ("function accountPage60(){return accountBase65()+(account60.user?account65():'')}", "function accountPage60(){return accountBase65()+(account60.user?account65():'')+healthPanel68()}"), ('function accountPage60(){', '// Smart Health Monitor 6.8: no network requests, no stored report.\nfunction healthPanel68(){\n const h=globalThis.SaleGoHealth68;\n if(!h)return \'<section class="panel"><h3>Smart Health Monitor</h3><p>Diagnóstico no disponible.</p></section>\';\n let syncMeta=null,local=\'unknown\';try{if(account60.user){syncMeta=readMeta61(account60.user.uid);local=\'ok\'}}catch{local=\'degraded\'}\n let localPush=account60.user?pushLocal62(account60.user.uid):null;\n let snapshot=h.snapshot({online:navigator.onLine,authStatus:account60.status,signed:!!account60.user,syncEnabled:cloud61.enabled,syncBusy:cloud61.busy,syncConflict:!!cloud61.conflicts,syncLast:syncMeta?.last,pushActive:!!localPush?.active,pushConfigured:!!push62.cfg,pushSupported:pushSupported62(),pushPermission:typeof Notification===\'undefined\'?\'unknown\':Notification.permission,adminAllowed:admin64.allowed,planChecked:mon65.checked,collectorMode:syncMode,local});\n return \'<section class="panel"><h3>Smart Health Monitor</h3><p class="small muted">Señales locales; no certifican permisos ni entrega de avisos.</p>\'+snapshot.map(([label,status])=>\'<p>\'+E(label)+\' · \'+E(status)+\'</p>\').join(\'\')+\'</section>\';\n}\nfunction accountPage60(){'), ('<script>', '<script src="./health68.js"></script>\n<script>')]

def patch_html(s):
    return apply_or_verify(s, PATCH_HTML_CHANGES)

PATCH_SW_CHANGES = [("const CACHE='radar-v6.7';", "const CACHE='radar-v6.8';"), ("const ASSETS=['./','./index.html',", "const ASSETS=['./','./index.html','./health68.js',"), ("const allowed=['','index.html',", "const allowed=['','index.html','health68.js',")]

def patch_sw(s):
    return apply_or_verify(s, PATCH_SW_CHANGES)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');a=p.parse_args()
    paths=[(Path('site/index.html'),patch_html),(Path('site/sw.js'),patch_sw)]
    out=[(path,fn(path.read_text(encoding='utf-8'))) for path,fn in paths]
    if not Path('site/health68.js').is_file(): raise SystemExit('Falta site/health68.js')
    if a.write:
        for path,value in out:
            if path.read_text(encoding='utf-8')!=value: path.write_text(value,encoding='utf-8')
    print('Cambios compatibles; '+('aplicados' if a.write else 'simulación, no se escribieron archivos'))
