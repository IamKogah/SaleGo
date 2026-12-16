"""Apply or verify the reviewed SaleGo 6.8 integration; fail on partial/incompatible changes."""
from pathlib import Path
import argparse
import re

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

PATCH_HTML_CHANGES = [("'brand-visits-v1','cards61','dark-v2'];", "'brand-visits-v1','cards61','dark-v2','personal63'];"), ("function accountPage60(){return accountBase65()+(account60.user?account65():'')}", "function accountPage60(){return accountBase65()+(account60.user?account65():'')+healthPanel68()}"), ('function accountPage60(){', "// Smart Health Monitor 6.8: no network requests, no stored report.\nfunction healthPanel68(){\n const h=globalThis.SaleGoHealth68;\n if(!h)return '<section id=\"healthPanel68\" class=\"panel\"><h3>Smart Health Monitor</h3><p>Diagnóstico no disponible.</p></section>';\n const uid=account60.user?.uid||'',current=uid?accountScope60===uid&&account60.auth?.currentUser?.uid===uid:accountScope60==='';\n let local='unknown',syncPending='unknown',syncLast=false;\n if(current)try{\n   const data=readLocal61(uid);\n   if(uid){const meta=readMeta61(uid);syncLast=!!meta.last;if(meta.enabled&&cloud61.uid===uid)syncPending=equal61(data,meta.base)?'clean':'pending'}\n   local='ok';\n }catch{local='degraded'}\n let localPush=uid&&current?pushLocal62(uid):null;\n let catalogAge='unknown';try{if(validDate(centralDate)){const days=(date(today())-date(centralDate))/86400000;catalogAge=days<0?'future':days>7?'old':'recent'}}catch{}\n let worker='unknown';try{worker=!('serviceWorker'in navigator)?'unsupported':navigator.serviceWorker.controller?'controlled':'uncontrolled'}catch{}\n const snapshot=h.snapshot({online:navigator.onLine,authStatus:account60.status,signed:!!uid&&current,syncEnabled:current&&cloud61.enabled,syncBusy:cloud61.busy,syncConflict:!!cloud61.conflicts,syncLast,syncPending,pushActive:!!localPush?.active,pushConfigured:!!push62.cfg,pushSupported:pushSupported62(),pushPermission:typeof Notification==='undefined'?'unknown':Notification.permission,adminAllowed:admin64.allowed,planChecked:mon65.checked,collectorMode:syncMode,catalogAge,worker,local});\n return '<section id=\"healthPanel68\" class=\"panel\"><h3>Smart Health Monitor</h3><p class=\"small muted\">Señales locales; no certifican permisos, vigencia de promociones ni entrega de avisos. No se realizan consultas adicionales a Firebase.</p><div aria-live=\"polite\">'+snapshot.map(([label,status])=>'<p>'+E(label)+' · '+E(status)+'</p>').join('')+'</div><button class=\"btn\" data-health68=\"refresh\">Actualizar diagnóstico</button></section>';\n}\ndocument.addEventListener('click',e=>{if(!e.target.closest('[data-health68=\"refresh\"]'))return;const panel=$('healthPanel68');if(panel){panel.outerHTML=healthPanel68();$('healthPanel68')?.querySelector('[data-health68=\"refresh\"]')?.focus()}});\nfunction accountPage60(){"), ('<script>', '<script src="./health68.js"></script>\n<script>')]

def verify_current(s, markers):
    # Newer builds already contain Health. Never replay a legacy patch on them.
    for marker in markers:
        if s.count(marker) != 1:
            raise ValueError('Integración 6.9.6 incompleta: '+marker[:65])
    return s

def patch_html(s):
    if 'src="./lifecycle696.js"' in s:
        return verify_current(s, [new for _,new in PATCH_HTML_CHANGES[:-1]] + [
            'src="./health68.js"', 'src="./lifecycle696.js"',
            '<script src="./health68.js"></script><script src="./lifecycle696.js"></script>\n<script>'])

    return apply_or_verify(s, PATCH_HTML_CHANGES)

PATCH_SW_CHANGES = [("const CACHE='radar-v6.7';", "const CACHE='radar-v6.8';"), ("const ASSETS=['./','./index.html',", "const ASSETS=['./','./index.html','./health68.js',"), ("const allowed=['','index.html',", "const allowed=['','index.html','health68.js',")]

def patch_sw(s):
    if 'radar-v6.9.6-' in s or 'lifecycle696.js' in s:
        if not re.match(r"^const CACHE='radar-v6\.9\.6-rc[0-9]+(?:-[a-z0-9]+)?';",s):
            raise ValueError('Versión de caché de staging inválida')
        return verify_current(s, ["const CACHE=", "const ASSETS=['./','./index.html','./health68.js','./lifecycle696.js',",
                                  "const allowed=['','index.html','health68.js','lifecycle696.js',"])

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
