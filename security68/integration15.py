"""Run only with demo-salego-s15 emulators. No changes to the served app."""
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from shutil import which
from uuid import uuid4
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SITE = ROOT.parent / 'site'
ORIGIN = 'http://127.0.0.1:18115/'
SDK = 'https://www.gstatic.com/firebasejs/13.5.0/'
AUTH = 'http://127.0.0.1:19099'
STORE = 'http://127.0.0.1:18080'
PROJECT = 'demo-salego-s15'


class DemoPage(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def do_GET(self):
        if self.path!='/':
            return self.send_error(404)
        html = (SITE/'index.html').read_text()
        # Only this intercepted browser response receives emulator bindings.
        html = html.replace(SDK, ORIGIN).replace('a.sdk=sdk;a.auth=auth;',
            f"sdk.connectAuthEmulator(auth,'{AUTH}');a.sdk=sdk;a.auth=auth;")
        html = html.replace('cloud61.db=sdk.getFirestore(account60.app);',
            "cloud61.db=sdk.getFirestore(account60.app);sdk.connectFirestoreEmulator(cloud61.db,'127.0.0.1',18080);")
        assert 'connectAuthEmulator' in html and 'connectFirestoreEmulator' in html
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(html.encode())

def serve(route):
    url = route.request.url
    if url.startswith((AUTH+'/', STORE+'/')):
        return route.continue_()
    if not url.startswith(ORIGIN):
        return route.abort()
    name = url[len(ORIGIN):]
    if not name:
        return route.continue_()
    if name=='firebase-config.json':
        return route.fulfill(json=dict(projectId=PROJECT,apiKey='AIza-demo-only',appId='1:15:web:demo',
                                      authDomain=PROJECT+'.firebaseapp.com'))
    if name in ('firebase-app.js','firebase-auth.js','firebase-firestore.js'):
        js=(ROOT/'node_modules/firebase'/name).read_text().replace(SDK,ORIGIN)
        return route.fulfill(content_type='text/javascript',body=js)
    if name in ('health68.js','lifecycle696.js','analytics694.js','ofertas.json','itau_expansion.json',
                'tenpo_59.json','estado.json','locales.json','itau_precision.json','campanas693.json'):
        return route.fulfill(path=SITE/name)
    route.fulfill(status=404)


def exercise(engine):
    opts={'executable_path':which('chromium')} if engine.name=='chromium' and which('chromium') else {}
    browser=engine.launch(**opts)
    email=uuid4().hex+'@example.invalid'
    password=uuid4().hex
    def visit(register):
        ctx=browser.new_context(service_workers='block',is_mobile=True,has_touch=True,viewport={'width':390,'height':844})
        ctx.route('**/*',serve)
        page=ctx.new_page()
        page.set_default_timeout(12000)
        page.on('dialog',lambda d:d.accept())
        page.goto(ORIGIN)
        page.wait_for_function("account60.status==='ready'")
        assert page.evaluate("!account60.user && !cloud61.enabled")
        page.evaluate("go('account')")
        if register:
            page.click('[data-ac60=register]')
            page.fill('#accountName60','Perfil de ensayo')
            page.check('#accountForm60 [name=consent]')
        page.fill('#accountEmail60',email)
        page.fill('#accountPassword60',password)
        page.click('#accountForm60 button[type=submit]')
        page.wait_for_function("accountScope60 && cloud61.uid===accountScope60 && !account60.busy")
        assert not page.evaluate("cloud61.enabled")
        page.click('.account-guest60')
        assert 'Elige tus bancos' in page.inner_text('.hero-copy')
        page.click('#accountBtn60')
        return page
    first=visit(True)
    first.evaluate("persist('fav',['itau696-tololo-beef'])")
    first.click('[data-cloud61=enable]')
    first.wait_for_function("readMeta61(cloud61.uid).last && !cloud61.busy")
    first.reload()
    first.wait_for_function("account60.user && cloud61.enabled && fav.has('itau696-tololo-beef')")
    first.evaluate("go('account')")
    with first.expect_download() as dl:
        first.click('[data-cloud61=backup]')
    backup=dl.value.path()
    second=visit(False)
    assert second.evaluate("!fav.size && !cloud61.enabled")
    second.click('[data-cloud61=enable]')
    second.wait_for_function("!cloud61.busy && fav.has('itau696-tololo-beef')")
    second.click('[data-cloud61=pause]')
    second.evaluate("persist('fav',[]);refreshLocal61()")
    assert second.evaluate("!fav.size")
    with second.expect_file_chooser() as fc:
        second.click('[data-cloud61=restore]')
    fc.value.set_files(backup)
    second.wait_for_function("fav.has('itau696-tololo-beef') && !cloud61.enabled")
    second.evaluate("adminEnter64()")
    assert second.evaluate("!admin64.allowed")
    second.evaluate("go('account')")
    second.click('[data-ac60=logout]')
    second.wait_for_function("!account60.user && !cloud61.uid && !fav.size")
    assert first.evaluate("!!account60.user")
    browser.close()
    print(engine.name,'session, sync, restore, permissions, logout OK',flush=True)


if __name__=='__main__':
    if (os.getenv('GCLOUD_PROJECT')!=PROJECT or os.getenv('FIRESTORE_EMULATOR_HOST')!='127.0.0.1:18080'
        or os.getenv('FIREBASE_AUTH_EMULATOR_HOST')!='127.0.0.1:19099'):
        raise SystemExit('Dedicated demo emulators only')
    with ThreadingHTTPServer(('127.0.0.1',18115),DemoPage) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        for browser_type in (pw.webkit,pw.chromium):
            exercise(browser_type)
        server.shutdown()
