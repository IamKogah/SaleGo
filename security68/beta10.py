"""Local browser regression for release detection and guest data."""
import json
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from launch693 import Quiet, SITE


def run():
    build = json.loads((SITE/'version.json').read_text())['build']
    assert f"radar-v{build}'" in (SITE/'sw.js').read_text()
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(SITE))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}/'
        with sync_playwright() as pw:
            browser = pw.webkit.launch()
            context = browser.new_context(viewport={'width':390,'height':844}, is_mobile=True, service_workers='block')
            context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin) and not r.request.url.endswith(('firebase-config.json','push-config.json')) else r.abort())
            page = context.new_page()
            page.set_default_timeout(7000)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(origin)
            page.wait_for_function("syncMode==='live'")
            assert page.evaluate('currentBuild') == build
            for screen in 'home calendar favorites cards savings assistant nearby compare alerts brands account settings'.split():
                page.evaluate('screen=>go(screen)', screen)
                assert page.locator('#view').get_attribute('data-screen') == screen, screen
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), screen
            assert page.locator('form[action="/_beta/logout"]').count() == 0
            plan = page.evaluate('account65()')
            assert '$1.990' not in plan and '$19.104' not in plan
            page.evaluate("go('account')")
            panel = page.locator('#sgPlans')
            panel.locator('summary').first.click()
            panel.get_by_text('Pymes y empresas', exact=True).wait_for()
            assert '$2.990 CLP al mes' in panel.inner_text()
            assert 'Pagos aún no habilitados' in panel.inner_text()
            assert panel.locator('form[data-plan]').count() == 0
            panel.get_by_text('Pymes y empresas', exact=True).click()
            assert '$9.990 CLP al mes' in panel.inner_text()
            assert '$19.990 CLP al mes' in panel.inner_text()
            assert panel.locator('form[data-plan]').count() == 0
            page.evaluate("go('settings')")
            assert page.evaluate("stats65([{plan:'plus',until:{toMillis:()=>100}}],1).scenario") == 1990
            assert page.evaluate("!pilotPolicy.ads && !pilotPolicy.billing && !pilotPolicy.partners")
            page.click('#checkBuild')
            page.get_by_text('Versión actualizada', exact=True).wait_for()
            page.evaluate("save('fav',['chile69-la-fete']);save('dark-v2',false)")
            page.route('**/version.json*',lambda r:r.fulfill(json={'build':'test.2'}))
            page.click('#checkBuild')
            page.click('#applyBuild')
            page.wait_for_url('**/?build=test.2')
            assert page.evaluate("fav.has('chile69-la-fete') && !document.body.classList.contains('dark')")
            assert not errors, errors
            browser.close()
        server.shutdown()
    print('12 screens, build detection, reload, favorites and theme OK')


if __name__ == '__main__':
    run()
