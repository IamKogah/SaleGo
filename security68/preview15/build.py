"""Package explicit staging assets. Provide the pinned Segno wheel as argv[1]."""
from pathlib import Path
import hashlib, sys, zipfile

root=Path(__file__).resolve().parent
site=root.parents[1]/'site'
wheel=Path(sys.argv[1])
if hashlib.sha256(wheel.read_bytes()).hexdigest()!='28c7d081ed0cf935e0411293a465efd4d500704072cdb039778a2ab8736190c7':
    raise ValueError('Expected segno-1.6.6-py3-none-any.whl')
files=('index.html analytics694.js health68.js lifecycle696.js sw.js manifest.webmanifest '
       'icon-192.png icon-512.png ofertas.json itau_expansion.json tenpo_59.json locales.json '
       'campanas693.json estado.json itau_precision.json').split()
with zipfile.ZipFile(sys.argv[2],'w',zipfile.ZIP_DEFLATED) as z:
    for n in ('Iniciar.cmd','HTTPS.cmd','servidor.py','LEEME.txt'):
        z.write(root/n,n)
    with zipfile.ZipFile(wheel) as src:
        for n in src.namelist():
            if n.startswith('segno/') and n.endswith('.py'):
                z.writestr(n,src.read(n))
        z.writestr('SEGNO-LICENSE.txt',src.read('segno-1.6.6.dist-info/licenses/LICENSE'))
    for n in files:
        data=(site/n).read_bytes()
        if n=='index.html':
            badge='<span style="display:inline-block;background:#F2D36B;color:#171719;font-size:12px;font-weight:700;padding:3px 8px;border-radius:8px">S15 · HF2-iOS</span>'
            data=data.decode().replace('<header class="topbar">',badge+'<header class="topbar">').replace('SMART DELIVERY · 6.9','SMART DELIVERY · '+badge).encode()
            assert data.count(b'HF2-iOS')==2
        if n=='sw.js':
            data=data.split(b'// Only fixed same-origin navigation')[0]
            assert b'showNotification' not in data
        z.writestr('site/'+n,data)
