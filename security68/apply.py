"""Apply small reviewed changes to SaleGo 6.7.3. Run from repo root, with clean tree."""
from pathlib import Path
import argparse

def replace_once(s, old, new):
    if s.count(old)!=1: raise ValueError('Base incompatible: '+old[:70])
    return s.replace(old,new,1)

def patch_html(s):
    s=replace_once(s,"'brand-visits-v1','cards61','dark-v2'];", "'brand-visits-v1','cards61','dark-v2','personal63'];")
    s=replace_once(s,"function accountPage60(){return accountBase65()+(account60.user?account65():'')}","function accountPage60(){return accountBase65()+(account60.user?account65():'')+healthPanel68()}")
    s=replace_once(s,"function accountPage60(){", """// Smart Health Monitor 6.8: no network requests, no stored report.
function healthPanel68(){
 const h=globalThis.SaleGoHealth68;
 if(!h)return '<section class="panel"><h3>Smart Health Monitor</h3><p>Diagnóstico no disponible.</p></section>';
 let syncMeta=null,local='unknown';try{if(account60.user){syncMeta=readMeta61(account60.user.uid);local='ok'}}catch{local='degraded'}
 let localPush=account60.user?pushLocal62(account60.user.uid):null;
 let snapshot=h.snapshot({online:navigator.onLine,authStatus:account60.status,signed:!!account60.user,syncEnabled:cloud61.enabled,syncBusy:cloud61.busy,syncConflict:!!cloud61.conflicts,syncLast:syncMeta?.last,pushActive:!!localPush?.active,pushConfigured:!!push62.cfg,pushSupported:pushSupported62(),pushPermission:typeof Notification==='undefined'?'unknown':Notification.permission,adminAllowed:admin64.allowed,planChecked:mon65.checked,collectorMode:syncMode,local});
 return '<section class="panel"><h3>Smart Health Monitor</h3><p class="small muted">Señales locales; no certifican permisos ni entrega de avisos.</p>'+snapshot.map(([label,status])=>'<p>'+E(label)+' · '+E(status)+'</p>').join('')+'</section>';
}
function accountPage60(){""")
    # Load classic script before inline code invokes render().
    if s.count('<script>')!=1: raise ValueError('Revisar orden de scripts manualmente')
    s=replace_once(s,'<script>','<script src="./health68.js"></script>\n<script>')
    return s

def patch_sw(s):
    s=replace_once(s,"const CACHE='radar-v6.7';","const CACHE='radar-v6.8';")
    s=replace_once(s,"const ASSETS=['./','./index.html',","const ASSETS=['./','./index.html','./health68.js',")
    s=replace_once(s,"const allowed=['','index.html',","const allowed=['','index.html','health68.js',")
    return s

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--write',action='store_true');a=p.parse_args()
    paths=[(Path('site/index.html'),patch_html),(Path('site/sw.js'),patch_sw)]
    out=[(path,fn(path.read_text(encoding='utf-8'))) for path,fn in paths]
    if not Path('site/health68.js').is_file(): raise SystemExit('Falta site/health68.js')
    if a.write:
        for path,value in out:path.write_text(value,encoding='utf-8')
    print('Cambios compatibles; '+('aplicados' if a.write else 'simulación, no se escribieron archivos'))
