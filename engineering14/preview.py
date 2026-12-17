"""Private offline preview with synthetic identity and disposable browser storage."""
from urllib.parse import urlsplit
from pathlib import Path
import json, subprocess

from compose import compose, HERE

SITE = HERE.parent/'site'
ORIGIN = 'https://salego-beta-sandbox.example.workers.dev'
fixture=json.loads(subprocess.check_output(['node',HERE/'fixture.mjs']))
profile = 'A'*43
blocked = []
errors = []


def local(route):
    request = route.request
    path = urlsplit(request.url).path
    if not request.url.startswith(ORIGIN+'/') or request.method!='GET' or path in (
        '/sw.js', '/firebase-config.json', '/push-config.json'):
        blocked.append(path)
        return route.abort()
    if path != '/' and path not in fixture['paths']:
        return route.abort()
    if path in fixture['catalogs']:
        return route.fulfill(json=fixture['catalogs'][path])
    file = (SITE/(path.lstrip('/') or 'index.html')).resolve()
    if not file.is_relative_to(SITE) or not file.is_file():
        return route.abort()
    if file.name=='index.html':
        meta=f'<meta name="beta-profile" content="{profile}" data-legacy="false">'
        html=compose(file.read_text().replace('<head>', '<head>'+meta))
        return route.fulfill(body=html,content_type='text/html',headers={
            'Cache-Control':'private, no-store',
            'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; worker-src 'none'; connect-src 'self'; img-src 'self' data:"})
    if file.name=='version.json':
        return route.fulfill(json={**json.loads(file.read_text()),'profile':profile})
    return route.fulfill(path=file)



def session(browser, width):
    context=browser.new_context(viewport={'width':width,'height':800},is_mobile=True,
        has_touch=True,service_workers='block',reduced_motion='reduce',accept_downloads=False)
    context.route('**/*',local)
    # WebKit rejects even intercepted navigations in offline mode.
    if browser.browser_type.name == 'chromium':
        context.set_offline(True)
    page=context.new_page()
    page.clock.set_fixed_time(fixture['date'])
    return context,page


if __name__=='__main__':
    from playwright.sync_api import sync_playwright
    import shutil
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=False,executable_path=shutil.which('chromium'))
        context,page=session(browser,390)
        page.goto(ORIGIN)
        print('Ensayo local · perfil ficticio · 17 de diciembre de 2026. Cierra la ventana para terminar.')
        page.wait_for_event('close',timeout=0)
        browser.close()
